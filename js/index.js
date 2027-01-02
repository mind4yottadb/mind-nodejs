/*###############################################################
#                                                               #
# Copyright (c) 2025-2026 DnaSoft BV and/or its subsidiaries.   #
# All rights reserved.                                          #
#                                                               #
#   This source code contains the intellectual property         #
#   of its copyright holder(s), and is made available           #
#   under a license.  If you do not know the terms of           #
#   the license, please stop and do not read further.           #
#                                                               #
###############################################################*/

const net = require('net')
const tls = require('tls')
const EventEmitter = require('node:events');

const nsProcess = require('./namespaces/process')
const nsServer = require('./namespaces/server')
const nsFs = require('./namespaces/fs')
const nsRESP3 = require('./namespaces/RESP3')
const nsDb = require('./namespaces/db')
const nsDbms = require('./namespaces/dbms')
const nsSession = require('./namespaces/session')
const nsStaticPool = require('./namespaces/_staticPool')
const staticPool = require('./static-pool')
const dynamicPool = require('./dynamic-pool')
const login = require('./login')

const utils = require('./utils')
const errors = require("./errors");

const requiredMind = '0.33.0'         // required server version

module.exports = {
    session: class mind extends EventEmitter {
        // ********************************
        // public methods and properties
        // ********************************
        connected = false               // true if connected
        loggedIn = false                // true if logged in
        useTls = false                  // true if tls is used
        #socket = null                      // socket object
        hTimer = null                       // connect timeout timer

        requiresMind = requiredMind         // required server version

        // namespaces
        server = new nsServer
        process = new nsProcess
        fs = new nsFs
        RESP3 = new nsRESP3
        db = new nsDb
        dbms = new nsDbms
        session = new nsSession
        _staticPool = new nsStaticPool

        connect = (host, port, username, password, options = {}) => {
            const that = this

            return new Promise(function (resolve, reject) {
                // perform validation
                if (typeof host !== 'string' || host === '') {
                    reject(new Error(errors.HOST_MUST_BE_STRING + 'host must be a string'));

                    return
                }

                if (typeof port !== 'number') {
                    reject(new Error(errors.PARAM_NOT_NUMBER + 'port must be a number'));

                    return
                }

                if (typeof username !== 'string' || username === '') {
                    reject(new Error(errors.PARAM_NOT_STRING + 'username must be a string'));

                    return
                }

                if (typeof password !== 'string' || password === '') {
                    reject(new Error(errors.PARAM_NOT_STRING + 'password must be a string'));

                    return
                }

                const err = utils.validateConnectOptions(options)
                if (err !== '') {
                    reject(new Error(err))

                    return
                }

                let hTimer = that.hTimer
                if ((options.connectTimeout && options.connectTimeout === 0) || options.connectTimeout === undefined) {
                    hTimer = that.hTimer = null

                } else {
                    hTimer = that.hTimer = setTimeout(function () {
                        that.#socket.destroy()

                        reject(new Error(errors.TIMEOUT_OCCURRED + 'timeout while trying to connect...'))

                    }, options.connectTimeout || 5000)
                }
                // TLS or plain
                if (options && options.useTls && options && options.useTls === true) {
                    that.userTls = true
                    try {
                        that.#socket = tls.connect(port, host, {rejectUnauthorized: (options && options.tlsRejectSelfSigned === false) ? false : true});
                        that.#socket.once('secureConnect', function () {
                            // on connected
                            socketInit(that, that.#socket, that.#writePacket, that.#readPacket, resolve, reject, username, password, options)
                        });
                        that.#socket.on('error', function (err) {
                            // on error
                            reject(err)
                        });
                    } catch (err) {
                        reject(err)

                        return
                    }

                } else {
                    if ((!options.protocol) || (options && options.protocol === 'tcp')) {
                        // TCP
                        try {
                            that.#socket = net.createConnection(port, host, async () => {
                                socketInit(that, that.#socket, that.#writePacket, that.#readPacket, resolve, reject, username, password, options)
                            })
                            that.#socket.on('error', function (err) {
                                // on error
                                reject(err)
                            });

                        } catch (err) {
                            reject(err)

                            return
                        }

                    } else {
                        // UDS
                        try {
                            that.#socket = net.createConnection(host, async () => {
                                socketInit(that, that.#socket, that.#writePacket, that.#readPacket, resolve, reject, username, password, options)
                            })
                            that.#socket.on('error', function (err) {
                                // on error
                                reject(err)
                            });

                        } catch (err) {
                            reject(err)

                            return
                        }
                    }
                }

                const socketInit = async function (that, lSocket, lWriter, lReader, resolve, reject, username, password, options) {
                    that.connected = true

                    if (hTimer !== null) clearTimeout(hTimer)

                    // mount event handler and route it to the event emitter
                    lSocket
                        .on('end', () => {
                            if (hTimer !== null) clearTimeout(hTimer)

                            that.disconnect()

                            that.emit('disconnect')
                        })
                        // mount event handler and route it to the event emitter
                        .on('error', err => {
                            if (hTimer !== null) clearTimeout(hTimer)

                            that.emit('socketError', err)
                        })

                    // force utf-8 encoding
                    lSocket.setEncoding('utf8')

                    // sends out the app name, if present
                    const appString = '+appName:' + (options.uApi && options.uApi.appName ? options.uApi.appName : '') + '\n'
                    lWriter(appString)

                    // perform the login
                    try {
                        await login(that, lWriter, lReader, resolve, reject, username, password, options)

                        that.loggedIn = true

                    } catch (err) {
                        that.connected = false
                        that.loggedIn = false

                        that.disconnect()
                    }
                }

                Object.defineProperties(that, {
                    hTimer: {
                        enumerable: false,
                        configurable: true
                    },
                })
            })
        }

        disconnect = () => {
            const guid = this.session.GUID

            if (this.#socket) {
                if (this.hTimer !== null) clearTimeout(this.hTimer)
                this.#socket.destroy()
            }
            this.connected = false
            this.loggedIn = false

            this.server = new nsServer
            this.process = new nsProcess
            this.fs = new nsFs
            this.RESP3 = new nsRESP3
            this.db = new nsDb
            this.dbms = new nsDbms
            this.session = new nsSession
            this._staticPool = new nsStaticPool

            this.session.GUID = guid
        }

        #writePacket = (msg) => {
            const that = this

            let total_sent = 0;
            while (total_sent < msg.length) {
                const msg_sliced = msg.slice(total_sent, msg.length);
                let sentOk

                try {
                    sentOk = that.#socket.write(msg_sliced)

                } catch (err) {
                    throw new Error(errors.SOCKET_DISCONNECTED + 'RuntimeError: ' + err.message);
                }

                if (!sentOk) throw new Error(errors.SOCKET_DISCONNECTED + 'RuntimeError: socket connection broken');

                total_sent = total_sent + msg_sliced.length;
            }
        }

        #readPacket = (callback) => {
            const commandTerminator = '\x03\r\n\x03\r\n'
            let buff = ''
            const that = this

            this.#socket.on('data', function (data) {
                buff += data.toString()

                // wait for packet terminator
                if (buff.slice(-6) === commandTerminator) {
                    that.#socket.removeAllListeners('data')
                    callback(buff.slice(0, -6))
                }
            })
        }
    },

    // ********************************
    // static pool
    // ********************************
    staticPool: class StaticPool extends EventEmitter {
        size = 0                    // size (in sessions)
        extension = 0               // extension size (in sessions)
        poolOptions = {      // pool options (optional)
            extensions: {
                retry: {
                    count: 30,              // how many times it should retry if error. 0 is NO RETRY. Values: 0 - 100
                    delay: 10,               // delay between the retries in ms. Values: 10 - 1000
                    delayRndMin: 10,         // minimum rnd value to be added to the delay in ms. Values: 1 - 100
                    delayRndMax: 20         // maximum rnd value to be added to the delay in ms. Values: 1 - 1000
                },
                dynamicMode: {
                    retainTime: 0,           // if greater than 0, it will reuse the extension. Value is in SECONDS
                }
            },
        }
        extensionInUse = 0          // how many extension sessions are currently in use
        sessions = []                 // sessions array
        host = ''                    // credentials to connect extensions
        port = 0                    // credentials to connect extensions
        username = ''                // credentials to connect extensions
        password = ''                // credentials to connect extensions
        options = {}                    // credentials to connect extensions
        timerTick = false           // internal timer
        guid = ''                    // the guid for the pool
        stats = {
            sessionsCreatedOk: 0,           // how many sessions were created
            sessionsCreatedInError: 0,      // how many session got error on creation
            sessionsPeak: 0,                // the maximum number of sessions used in the pool
            sessionsDone: 0,                 // the number of sessions that were terminated with done()

            extendsCreatedOk: 0,            // how many extends got created
            extendsCreatedWithRetry: 0,     // how many extends were created with a retry
            extendsCreatedInError: 0,       // how many extends got error on creation
            extendsRemoved: 0,              // how many extends got removed
            extendsPeak: 0,                 // the maximum number of extensions used in the pool
            extendsDone: 0,                 // the number of extended sessions that were terminated with done()
            extendsDynamicDone: 0,           // number of dynamic extensions done
            extendsDynamicReused: 0,        // number of dynamic extensions re-used
            extendsDynamicRemoved: 0,        // number of dynamic extensions removed

            noMoreSlotsHits: 0,             // how many times no more slots were available and the getSession() had to wait
            noMoreSlotsHitsResolved: 0,     // how many sessions got successfully released when pool is fully busy
            timeoutExpired: 0,              // how many times a timeout expired while getting a session
            remoteDisconnects: 0,           // how many sessions got remotely disconnected
        }

        devOps = {
            session: {},                    // the devOps session
            sessionInUse: false,            // devOp session inUse flag
            sessions: {},                   // mirror of pool.sessions()
            devOpsProcessRetryDelay: 5,     // pool time (in ms.) of the timeout circuitry of _static_pool._getDevOpsProcess()
            devOpsCallTimeout: 10000,       // timeout (in ms.) of all devOps calls using _static_pool._getDevOpsProcess()

            _getDevOpsSession: function (timeout = 0) {
                return staticPool.devOps._getDevOpsSession(this, timeout)
            },

            getServerStats: async function () {
                return await staticPool.devOps.getServerStats(this)
            },

            setLogLevel: async function (logLevel) {
                return await staticPool.devOps.setLogLevel(this, logLevel)
            },

            setDumpRequest: async function (value) {
                return await staticPool.devOps.setDumpRequest(this, value)
            },

            setDumpResponse: async function (value) {
                return await staticPool.devOps.setDumpResponse(this, value)
            },

            setStats: async function (value) {
                return await staticPool.devOps.setStats(this, value)
            },

            setErrorDump: async function (value) {
                return await staticPool.devOps.setErrorDump(this, value)
            },

            setIdleTimeout: async function (timeout) {
                return await staticPool.devOps.setIdleTimeout(this, timeout)
            },

            resetSettings: async function () {
                return await staticPool.devOps.resetSettings(this)
            },

            resetServerStats: async function () {
                return await staticPool.devOps.resetServerStats(this)
            },

            addProcessToPool: async function (GUID, pid) {
                return await staticPool.devOps.addProcessToPool(this, GUID, pid)
            },

            removeProcessFromPool: async function (GUID, pid) {
                return await staticPool.devOps.removeProcessFromPool(this, GUID, pid)
            }
        }

        constructor(size, extension = 0, options) {
            super();

            if (typeof size === 'undefined') {
                throw new Error(errors.PARAM_MISSING + 'Missing pool size')
            }

            if (typeof size !== 'number') {
                throw new Error(errors.PARAM_NOT_NUMBER + 'Pool size must be a number')
            }

            if (extension && typeof extension !== 'number') {
                throw new Error(errors.PARAM_NOT_NUMBER + 'Pool extension must be a number')
            }

            if (size < 2) {
                throw new Error('Pool size must be at least 2')
            }

            if (extension && extension < 0) {
                throw new Error('Pool extension can not be negative')
            }

            if (options && typeof options !== 'object') {
                throw new Error(errors.PARAM_NOT_OBJECT + 'pool options must be an object')
            }

            this.size = size
            this.extension = extension

            if (options) {
                if (options.extensions && typeof options.extensions !== 'object') {
                    throw new Error(errors.PARAM_NOT_OBJECT + 'extensions must be an object')
                }

                if (options.extensions) {
                    if (options.extensions.retry && typeof options.extensions.retry !== 'object') {
                        throw new Error(errors.PARAM_NOT_OBJECT + 'extensions.retry must be an object')
                    }

                    if (options.extensions.retry) {
                        if (options.extensions.retry.count && typeof options.extensions.retry.count !== 'number') {
                            throw new Error(errors.PARAM_NOT_NUMBER + 'retry.count must be a number')
                        }

                        if (options.extensions.retry.count) {
                            if (options.extensions.retry.count < 0 || options.extensions.retry.count > 100) {
                                throw new Error(errors.PARAM_BAD_VALUE + 'retry.count must be >=0 and <=100')
                            }

                            this.poolOptions.extensions.retry.count = options.extensions.retry.count
                        }

                        if (options.extensions.retry.delay && typeof options.extensions.retry.delay !== 'number') {
                            throw new Error(errors.PARAM_NOT_NUMBER + 'retry.delay must be a number')
                        }

                        if (options.extensions.retry.delay) {
                            if (options.extensions.retry.delay < 10 || options.extensions.retry.delay > 1000) {
                                throw new Error(errors.PARAM_BAD_VALUE + 'retry.delay must be >=10 and <=1000')
                            }

                            this.poolOptions.extensions.retry.delay = options.extensions.retry.delay
                        }

                        if (options.extensions.retry.delayRndMin) {
                            if (options.extensions.retry.delayRndMin < 1 || options.extensions.retry.delayRndMin > 100) {
                                throw new Error(errors.PARAM_BAD_VALUE + 'retry.delayRndMin be >=1 and <=100')
                            }

                            this.poolOptions.extensions.retry.delayRndMin = options.extensions.retry.delayRndMin
                        }

                        if (options.extensions.retry.delayRndMax) {
                            if (options.extensions.retry.delayRndMax < 1 || options.extensions.retry.delayRndMax > 500) {
                                throw new Error(errors.PARAM_BAD_VALUE + 'retry.delayRndMax must be >=1 and <=1000')
                            }

                            this.poolOptions.extensions.retry.delayRndMax = options.extensions.retry.delayRndMax
                        }
                    }

                    if (options.extensions.dynamicMode) {
                        if (typeof options.extensions.dynamicMode !== 'object' || options.extensions.dynamicMode === null) {
                            throw new Error(errors.PARAM_NOT_OBJECT + 'extensions.dynamicMode must be an object')
                        }

                        if (options.extensions.dynamicMode.retainTime) {
                            if (typeof (options.extensions.dynamicMode.retainTime) !== 'number') {
                                throw new Error(errors.PARAM_NOT_NUMBER + 'dynamicMode.retainTime must be a number')
                            }

                            if (options.extensions.dynamicMode.retainTime < 0 || options.extensions.dynamicMode.retainTime > 100000) {
                                throw new Error(errors.PARAM_BAD_VALUE + 'dynamicMode.retainTime must be >= 0 and < 100000')
                            }

                            this.poolOptions.extensions.dynamicMode.retainTime = options.extensions.dynamicMode.retainTime
                        }
                    }
                }

                if (options.devOpsProcessRetryDelay) {
                    if (typeof (options.devOpsProcessRetryDelay) !== 'number') {
                        throw new Error(errors.PARAM_NOT_NUMBER + 'devOpsProcessRetryDelay must be a number')
                    }

                    if (options.devOpsProcessRetryDelay < 2 || options.devOpsProcessRetryDelay > 100) {
                        throw new Error(errors.PARAM_BAD_VALUE + 'devOpsProcessRetryDelay must be >= 2 and < 100')
                    }

                    this.devOps.devOpsProcessRetryDelay = options.devOpsProcessRetryDelay
                }

                if (options.devOpsCallTimeout) {
                    if (typeof (options.devOpsCallTimeout) !== 'number') {
                        throw new Error(errors.PARAM_NOT_NUMBER + 'devOpsCallTimeout must be a number')
                    }

                    if (options.devOpsCallTimeout < 5 || options.devOpsCallTimeout > 100000) {
                        throw new Error(errors.PARAM_BAD_VALUE + 'devOpsCallTimeout must be >= 5 and < 100000')
                    }

                    this.devOps.devOpsCallTimeout = options.devOpsCallTimeout
                }
            }

            Object.defineProperties(this, {
                size: {
                    enumerable: false,
                    configurable: true
                },
                extension: {
                    enumerable: false,
                    configurable: true
                },
                poolOptions: {
                    enumerable: false,
                    configurable: true
                },
                extensionInUse: {
                    enumerable: false,
                    configurable: true
                },
                sessions: {
                    enumerable: false,
                    configurable: true
                },
                waitQueue: {
                    enumerable: false,
                    configurable: true
                },
                host: {
                    enumerable: false,
                    configurable: true
                },
                port: {
                    enumerable: false,
                    configurable: true
                },
                username: {
                    enumerable: false,
                    configurable: true
                },
                password: {
                    enumerable: false,
                    configurable: true
                },
                options: {
                    enumerable: false,
                    configurable: true
                },
                timerTick: {
                    enumerable: false,
                    configurable: true
                },
                stats: {
                    enumerable: false,
                    configurable: true
                },
                hidePropsInObject: {
                    enumerable: false,
                    configurable: true
                }
            })

            Object.defineProperties(this.devOps, {
                _getDevOpsSession: {
                    enumerable: false,
                    configurable: true
                },

                sessionInUse: {
                    enumerable: false,
                    configurable: true
                },

                session: {
                    enumerable: false,
                    configurable: true
                },

                sessions: {
                    enumerable: false,
                    configurable: true
                },

                ERROR_DUMP_NONE: {
                    value: 0,
                    enumerable: true,
                    configurable: true,
                    writable: false
                },

                ERROR_DUMP_BRIEF: {
                    value: 1,
                    enumerable: true,
                    configurable: true,
                    writable: false
                },

                ERROR_DUMP_FULL: {
                    value: 2,
                    enumerable: true,
                    configurable: true,
                    writable: false
                },

                STATS_NONE: {
                    value: 0,
                    enumerable: true,
                    configurable: true,
                    writable: false
                },

                STATS_GRAND_TOTALS: {
                    value: 1,
                    enumerable: true,
                    configurable: true,
                    writable: false
                },

                STATS_DETAILS: {
                    value: 2,
                    enumerable: true,
                    configurable: true,
                    writable: false
                },

                DUMP_REQUEST_OFF: {
                    value: 0,
                    enumerable: true,
                    configurable: true,
                    writable: false
                },

                DUMP_REQUEST_ON: {
                    value: 1,
                    enumerable: true,
                    configurable: true,
                    writable: false
                },

                DUMP_RESPONSE_OFF: {
                    value: 0,
                    enumerable: true,
                    configurable: true,
                    writable: false
                },

                DUMP_RESPONSE_ON: {
                    value: 1,
                    enumerable: true,
                    configurable: true,
                    writable: false
                },

                LOG_LEVEL_NONE: {
                    value: 0,
                    enumerable: true,
                    configurable: true,
                    writable: false
                },

                LOG_LEVEL_SESSIONS: {
                    value: 1,
                    enumerable: true,
                    configurable: true,
                    writable: false
                },

                LOG_LEVEL_COMMANDS: {
                    value: 2,
                    enumerable: true,
                    configurable: true,
                    writable: false
                },

                LOG_LEVEL_TIMINGS: {
                    value: 3,
                    enumerable: true,
                    configurable: true,
                    writable: false
                },

            })

            this.devOps.sessions = this.sessions
        }

        create = async function (host, port, username, password, options = {}) {
            return new Promise(async (resolve, reject) => {
                try {
                    await staticPool.create(this, module, host, port, username, password, options)

                    resolve()

                } catch (err) {
                    reject(err)
                }

            })
        }

        destroy = function () {
            staticPool.destroy(this)
        }

        rundown = async function () {
            await staticPool.rundown(this)
        }

        getSession = async function (timeout = 0) {
            return await staticPool.getSession(this, module, timeout)
        }

        getStatus = function (formatNumbers = false) {
            return staticPool.getStatus(this, formatNumbers)
        }

        resetStatus = function () {
            staticPool.resetStatus(this)
        }

        changeSize = async function (newSize) {
            return await staticPool.changeSize(this, module, newSize)
        }

        changeExtension = function (newSize) {
            return staticPool.changeExtension(this, newSize)
        }

        // ******************
        // hide internal props in object to programmers
        // ******************
        hidePropsInObject = function (obj) {
            Object.defineProperties(obj.session, {
                _staticPool: {
                    enumerable: false,
                    configurable: true
                },
                that: {
                    enumerable: false,
                    configurable: true
                },
                ix: {
                    enumerable: false,
                    configurable: true
                },
                poolSlot: {
                    enumerable: false,
                    configurable: true
                },
                hTimer: {
                    enumerable: false,
                    configurable: true
                },
            })
        }
    },

    // ********************************
    // dynamic pool
    // ********************************
    dynamicPool: class DynamicPool {
        constructor(params = {}, maxSize = 0) {
            // validate login params
            // host, port, username, password, options = {},

            if (typeof params !== 'object' || Array.isArray(params) === true) {
                throw new Error(errors.PARAM_NOT_OBJECT + 'params is not an object')
            }

            if (params === null) {
                throw new Error(errors.PARAM_NOT_OBJECT + 'params is not an object')
            }

            if (Object.keys(params).length === 0) {
                throw new Error(errors.PARAM_IS_EMPTY + 'params is empty')
            }

            if (params.host === undefined) {
                throw new Error(errors.PARAM_MISSING + 'Missing params.host')
            }

            if (typeof params.host !== 'string') {
                throw new Error(errors.PARAM_NOT_STRING + 'params.host must be a string')
            }

            if (params.host === '') {
                throw new Error(errors.STRING_IS_EMPTY + 'params.host can not be an empty string')
            }

            if (params.port === undefined) {
                throw new Error(errors.PARAM_MISSING + 'Missing params.port')
            }

            if (typeof params.port !== 'number') {
                throw new Error(errors.PARAM_NOT_NUMBER + 'params.port must be a number')
            }

            if (params.host < 0) {
                throw new Error(errors.PARAM_NOT_GREATER_THAN_ZERO + 'params.port must be a positive number')
            }

            if (params.username === undefined) {
                throw new Error(errors.PARAM_MISSING + 'Missing params.username')
            }

            if (typeof params.username !== 'string') {
                throw new Error(errors.PARAM_NOT_STRING + 'params.username must be a string')
            }

            if (params.username === '') {
                throw new Error(errors.STRING_IS_EMPTY + 'params.username can not be an empty string')
            }

            if (params.password === undefined) {
                throw new Error(errors.PARAM_MISSING + 'Missing params.password')
            }

            if (typeof params.password !== 'string') {
                throw new Error(errors.PARAM_NOT_STRING + 'params.password must be a string')
            }

            if (params.password === '') {
                throw new Error(errors.STRING_IS_EMPTY + 'params.password can not be an empty string')
            }

            if (params.options && typeof params.options !== 'object') {
                throw new Error(errors.PARAM_NOT_OBJECT + 'params.options must be an object')
            }

            if (typeof maxSize !== 'number') {
                throw new Error(errors.PARAM_NOT_NUMBER + 'Pool maximum size must be a number')
            }

            if (maxSize < 0) {
                throw new Error(errors.PARAM_NOT_ZERO_OR_GREATER + 'Pool maximum size must be equal or greater than 0')
            }

            this.host = params.host
            this.port = params.port
            this.username = params.username
            this.password = params.password
            this.options = params.options
            this.maxSize = maxSize

            Object.defineProperties(this, {
                maxSize: {
                    enumerable: false,
                    configurable: true
                },
                sessions: {
                    enumerable: false,
                    configurable: true
                },
                host: {
                    enumerable: false,
                    configurable: true
                },
                port: {
                    enumerable: false,
                    configurable: true
                },
                username: {
                    enumerable: false,
                    configurable: true
                },
                password: {
                    enumerable: false,
                    configurable: true
                },
                options: {
                    enumerable: false,
                    configurable: true
                },
            })
        }

        maxSize = 0
        sessions = {}
        host = ''
        port = 0
        username = ''
        password = ''
        options = {}

        stats = {
            inUseError: 0,             // how many times no more slots were available and the getSession() had to wait
            remoteDisconnects: 0,           // how many sessions got remotely disconnected
        }


        config = {
            shrink: function () {

            },
            expand: function () {

            },
            changeExtension: function () {

            },
            currentSettings: function () {

            },
            server: {
                getCurrentSettings: function () {

                },
                changeLogLevel: function () {

                },
                changeLogDumpRequest: function () {

                },
                changeLogDumpResponse: function () {

                },
                changeStatsMode: function () {

                },
                changeErrorDump: function () {

                }
            }
        }

        createNewSession = async function (timeout = 0) {
            return await dynamicPool.createNewSession(this, module, timeout)
        }

        getSessionByGUID = async function (GUID, timeout = 1000) {
            return await dynamicPool.getSessionByGUID(this, module, GUID, timeout)
        }

        terminateSession = async function (GUID) {
            await dynamicPool.terminateSession(this, GUID)
        }

        terminatePool = async function () {
            await dynamicPool.terminatePool(this)
        }

        getStatus = async function () {
            return await dynamicPool.getStatus(this)
        }

        verifyConnection = async function () {
            return new Promise(async (resolve, reject) => {
                try {
                    await dynamicPool.verifyConnection(this, module)

                    resolve()

                } catch (err) {
                    reject(err)
                }
            })
        }
    }
}

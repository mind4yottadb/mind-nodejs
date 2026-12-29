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
const errors = require("./errors")
const {size} = require("lodash")
const utils = require("./utils")

const noMoreHitsTimeout = 30

module.exports = {
    create: async function (that, classModule, host, port, username, password, options) {
        return new Promise(async (resolve, reject) => {
            // regular sessions
            for (let ix = 0; ix < that.size; ix++) {
                const session = new classModule.exports.session

                try {
                    await session.connect(host, port, username, password, options)

                    that.sessions.push({
                        session: session,
                        inUse: false,
                        isExtension: false,
                        isExtensionDynamic: false,
                        callsCounter: 0
                    })

                    session.on('disconnect', function () {
                        for (let ix in that.sessions) {
                            if (that.sessions[ix].session.session.GUID === this.session.GUID) {
                                that.sessions.splice(ix, 1)
                            }
                        }

                        that.stats.remoteDisconnects++
                        that.size--
                    })

                } catch (err) {
                    reject(err)

                    return
                }
            }

            // devOps session
            that.devOps.session = new classModule.exports.session

            try {
                await that.devOps.session.connect(host, port, username, password, options)
                that.devOps.sessionInUse = true

                Object.assign(that.devOps.session, {
                    done: function () {
                        that.devOps.sessionInUse = false
                    }
                })

                // initialize the pids and register the unique guid for this pool on the server
                that.guid = await that.devOps.session._staticPool._register(that)

                // and make it read only
                Object.defineProperties(that, {
                    guid: {
                        writable: false,
                    },
                })

                // flag the devOps session as not in use
                that.devOps.sessionInUse = false

            } catch (err) {
                reject(err)

                return
            }

            // are we using dynamic extensions?
            if (that.poolOptions.extensions.dynamicMode.retainTime !== 0) {
                setInterval(() => {
                    // filter only extensions not in use
                    const buffer = that.sessions.filter(session => session.isExtensionDynamic === true && session.inUse === false)

                    // and check the expiration
                    const timestamp = Date.now()
                    buffer.forEach(session => {
                        if ((timestamp - session.timestamp) / 1000 >= that.poolOptions.extensions.dynamicMode.retainTime) {
                            if (typeof session.session.process.pid === "number") {
                                // we can delete this
                                session.session.done()
                                session.session.cleanupAndUpdate()
                                session.session.disconnect()
                            }
                        }
                    })

                }, that.poolOptions.extensions.dynamicMode.retainTime * 1000)
            }

            that.host = host
            that.port = port
            that.username = username
            that.password = password
            that.options = options

            that.devOps.sessionInUse = false

            resolve()
        })
    },

    changeSize: function (that, classModule, newSize) {
        return new Promise(async (resolve, reject) => {
            if (that.sessions.length === 0) {
                reject(new Error(errors.POOL_NOT_INITIALIZED + 'pool not initialized'))

                return
            }

            if (typeof newSize !== 'number') {
                reject(new Error(errors.PARAM_NOT_NUMBER + 'newSize must be a number'))

                return
            }

            if (newSize < 2) {
                reject(new Error(errors.POOL_SIZE_NOT_MIN_TWO + 'newSize must be greater than 1'))

                return
            }

            if (newSize === that.size) {
                reject(new Error(errors.POOL_NEWSIZE_SAME_AS_SIZE + 'the new size must be different than the current size'))

                return
            }

            if (newSize > that.size) {
                // we can extend the size, let's connect the new sessions
                for (let ix = 0; ix < newSize - that.size; ix++) {
                    const session = new classModule.exports.session

                    try {
                        await session.connect(that.host, that.port, that.username, that.password, that.options)
                        that.sessions.push({
                            session: session,
                            inUse: false,
                            isExtension: false
                        })

                        session.on('disconnect', function () {
                            for (let ix in that.sessions) {
                                if (that.sessions[ix].session.session.GUID === this.session.GUID) {
                                    that.sessions.splice(ix, 1)
                                }
                            }

                            that.stats.remoteDisconnects++
                            that.size--
                        })

                    } catch (err) {
                        reject(err)

                        return
                    }

                }

                // update size
                that.size = newSize

                resolve()

            } else {
                // we need to shrink
                // we start allocating the sessions to be removed, then disconnect them and change the size
                const freeSlots = that.sessions.filter(session => session.inUse === false)

                // verify that there are enough sessions to be removed
                if (newSize > freeSlots.length) {
                    reject(new Error(errors.POOL_TOO_MANY_SESSIONS_IN_USE + 'Can not shrink due to sessions in use'))

                    return
                }

                // lock up the free sessions to ensure nobody gets them while disconnecting
                freeSlots.forEach(session => {
                    session.session.inUse = true
                })

                // disconnect them and remove them from the sessions array
                let deleteCount = 0
                let ix = that.sessions.length

                while (ix--) {
                    if (that.sessions.sessionInUse === true) continue
                    if (deleteCount === that.size - newSize) break

                    deleteCount++

                    freeSlots[ix].session.disconnect()

                    that.sessions.splice(ix, 1)
                }

                // update size
                that.size = newSize

                resolve()
            }
        })
    },

    changeExtension: function (that, newSize) {
        return new Promise(async (resolve, reject) => {
            if (that.sessions.length === 0) {
                reject(new Error(errors.POOL_NOT_INITIALIZED + 'pool not initialized'))

                return
            }

            if (typeof newSize !== 'number') {
                reject(new Error(errors.PARAM_NOT_NUMBER + 'newSize must be a number'))

                return
            }

            if (newSize < 0) {
                reject(new Error(errors.PARAM_NOT_ZERO_OR_GREATER + 'newSize must be equal or greater than 0'))

                return
            }

            if (newSize === that.extension) {
                reject(new Error(errors.POOL_NEWSIZE_SAME_AS_SIZE + 'the new size must be different than the current size'))

                return
            }

            that.extension = newSize

            resolve()

        })
    },

    destroy: function (that) {
        if (that.sessions.length === 0) {
            throw new Error(errors.POOL_NOT_INITIALIZED + 'pool not initialized')
        }

        that.sessions.forEach(async session => session.session.disconnect())

        that.devOps.session.disconnect()

        that.sessions = []
    },

    rundown: async function (that) {
        if (that.sessions.length === 0) {
            throw new Error(errors.POOL_NOT_INITIALIZED + 'pool not initialized')
        }

        let session

        try {
            session = await that.devOps._getDevOpsSession()
            await session._staticPool._rundown()

            session.disconnect()

            that.sessions = []

        } catch (err) {
            try {
                session.done()
            } catch (err) {
            }

            throw new Error(err.message)
        }
    },

    getSession: async function (that, classModule, timeout) {
        return new Promise(async (resolve, reject) => {
            if (that.sessions.length === 0) {
                reject(new Error(errors.POOL_NOT_INITIALIZED + 'pool not initialized'))

                return
            }

            const freeSlotIx = that.sessions.findIndex(session => session.inUse === false && session.isExtension === false)
            let hInterval = null

            // can we get a normal session?
            if (freeSlotIx > -1) {
                that.sessions[freeSlotIx].inUse = true

                Object.assign(that.sessions[freeSlotIx].session, {
                    that: that,
                    ix: freeSlotIx,
                    done: function () {
                        that.stats.sessionsDone++

                        that.sessions[this.ix].inUse = false
                    }
                })

                that.stats.sessionsCreatedOk++

                const sessionsInUse = that.sessions.filter(session => session.inUse === true && session.isExtension === false)
                if (sessionsInUse.length > that.stats.sessionsPeak) that.stats.sessionsPeak = sessionsInUse.length

                that.hidePropsInObject(that.sessions[freeSlotIx])

                that.sessions[freeSlotIx].callsCounter++

                resolve(that.sessions[freeSlotIx].session)

                return
            }

            // can we re-use dynamic extensions?
            if (that.poolOptions.extensions.dynamicMode.retainTime > 0) {
                const sessionsAvailable = that.sessions.filter(session => session.inUse === false && session.isExtension === true && session.isExtensionDynamic === true)

                if (sessionsAvailable.length > 0) {
                    // reuse extension
                    sessionsAvailable[0].timestamp = Date.now()
                    sessionsAvailable[0].inUse = true

                    that.stats.extendsDynamicReused++

                    sessionsAvailable[0].callsCounter++

                    resolve(sessionsAvailable[0].session)

                    return
                }
            }

            // can we extend?
            if (that.extension > 0 && (that.extension - that.extensionInUse) > 0) {
                const session = new classModule.exports.session
                let connected = false
                let socketError = 'Not set'

                // *******************************
                // implement retry circuitry
                // *******************************
                for (let retry = -1; retry <= (that.poolOptions.extensions.retry.count - 1); retry++) {
                    if (connected === true) break

                    try {
                        await session.connect(that.host, that.port, that.username, that.password, that.options)

                        connected = true

                        if (retry !== -1) {
                            that.stats.extendsCreatedWithRetry++
                        }

                        break

                    } catch (err) {
                        socketError = err

                        await utils.sleep(that.poolOptions.extensions.retry.delay + utils.getRandom(that.poolOptions.extensions.retry.delayRndMin, that.poolOptions.extensions.retry.delayRndMax))
                    }
                }

                // if failed, throw
                if (connected === false) {
                    that.stats.extendsCreatedInError++

                    reject((socketError.message ? socketError.message : socketError) + ' after ' + that.poolOptions.extensions.retry.count)

                    return
                }

                // or finalize the new session
                const newSession = {
                    session: session,
                    guid: session.session.GUID,
                    inUse: true,
                    isExtension: true,
                    isExtensionDynamic: that.poolOptions.extensions.dynamicMode.retainTime !== 0,
                    timestamp: that.poolOptions.extensions.dynamicMode.retainTime === 0 ? 0 : Date.now(),
                    callsCounter: 0
                }

                that.sessions.push(newSession)

                that.stats.extendsCreatedOk++

                // update stats
                const sessionsInUse = that.sessions.filter(session => session.inUse === true && session.isExtension === true)
                if (sessionsInUse.length > that.stats.extendsPeak) that.stats.extendsPeak = sessionsInUse.length

                // add done() function
                Object.assign(newSession.session, {
                    that: that,
                    newSession: newSession,
                    done: function () {
                        if (this.newSession.isExtensionDynamic === false) {
                            // static extension
                            const ix = that.sessions.findIndex(session => {
                                return session.session.session.GUID === this.newSession.session.session.GUID
                            })

                            that.sessions[ix].session.disconnect()

                            // remove process from server pool
                            try {
                                this.that.devOps.removeProcessFromPool(this.that.guid, this.that.sessions[ix].session.process.pid)

                            } catch (err) {
                                throw new Error(errors.GENERAL_ERROR + err.message + ' while removing process from pool')
                            }

                            that.sessions.splice(ix, 1)

                            that.extensionInUse--

                            that.stats.extendsDone++

                            that.stats.extendsRemoved++

                        } else {
                            // release to dynamic extension pool
                            this.newSession.inUse = false               // flag it as free
                            this.newSession.timestamp = Date.now()      // update timestamp for auto-shutdown

                            that.stats.extendsDynamicDone++
                        }
                    },

                    cleanupAndUpdate: async function () {
                        const ix = that.sessions.findIndex(session => {
                            return session.session.session.GUID === this.newSession.session.session.GUID
                        })

                        // remove process from server pool
                        try {
                            this.that.devOps.removeProcessFromPool(this.that.guid, this.that.sessions[ix].session.process.pid)

                        } catch (err) {
                            throw new Error(errors.GENERAL_ERROR + err.message + ' while removing process from pool')
                        }

                        this.that.sessions.splice(ix, 1)
                        that.extensionInUse--
                        that.stats.extendsRemoved++
                        that.stats.extendsDynamicRemoved++

                    }
                })

                session.on('disconnect', function () {
                    if (this.that.sessions[ix].session.isExtensionDynamic === true) {
                        that.stats.extendsDynamicRemoved++
                    }
                    this.that.sessions.splice(this.ix, 1)
                    that.stats.remoteDisconnects++
                    that.extensionInUse--
                    that.stats.extendsRemoved++
                })

                that.hidePropsInObject(newSession)

                that.extensionInUse++

                newSession.callsCounter++

                resolve(newSession.session)

                // add process to server pool
                try {
                    that.devOps.addProcessToPool(that.guid, newSession.session.process.pid)

                } catch (err) {
                    throw new Error(errors.GENERAL_ERROR + err.message + ' while adding process to pool')
                }

                return
            }

            // *****************************************
            // HERE WE ARE OUT OF SLOTS AND / OR EXTENSIONS
            // *****************************************

            that.stats.noMoreSlotsHits++
            that.emit('noMoreSlotsHits')

            that.timerTick -= false

            // do we have a timeout?
            let hTimeout = 0
            if (timeout > 0) {
                // setup main timer
                hTimeout = setTimeout(async () => {
                    that.stats.timeoutExpired++
                    that.emit('timeoutExpired')

                    reject(new Error(errors.TIMEOUT_OCCURRED + 'timeout expired while trying to get a session'))

                }, timeout)

            }

            hInterval = setInterval(async () => {
                // is there a slot available?
                if (that.timerTick === true) {
                    clearInterval(hInterval)
                    hInterval = null

                    return
                }

                const freeSlotIx = that.sessions.findIndex(session => session.inUse === false && session.isExtension === false)
                //const freeSlots = that.sessions.filter(session => session.inUse === false)

                if (freeSlotIx > -1) {
                    that.timerTick = true

                    clearTimeout(hTimeout)
                    clearInterval(hInterval)
                    hInterval = null

                    Object.assign(that.sessions[freeSlotIx].session, {
                        that: that,
                        ix: freeSlotIx,
                        done: function () {

                            that.stats.sessionsDone++

                            that.sessions[this.ix].inUse = false
                        }
                    })

                    that.hidePropsInObject(that.sessions[freeSlotIx])

                    that.sessions[freeSlotIx].inUse = true

                    that.stats.sessionsCreatedOk++
                    that.stats.noMoreSlotsHitsResolved++
                    that.emit('noMoreSlotsHitsResolved')

                    const sessionsInUse = that.sessions.filter(session => session.inUse === true && session.isExtension === false)
                    if (sessionsInUse.length > that.stats.sessionsPeak) that.stats.sessionsPeak = sessionsInUse.length

                    resolve(that.sessions[freeSlotIx].session)

                    return
                }

                // can we extend?
                if (that.extension > 0 && (that.extension - that.extensionInUse) > 0) {
                    that.timerTick = true

                    clearTimeout(hTimeout)
                    clearInterval(hInterval)
                    hInterval = null

                    const session = new classModule.exports.session

                    try {
                        await session.connect(that.host, that.port, that.username, that.password, that.options)

                    } catch (err) {
                        that.stats.extendsCreatedInError++

                        reject(err)

                        return
                    }

                    const newSession = {
                        session: session,
                        guid: session.session.GUID,
                        inUse: true,
                        isExtension: true
                    }

                    that.sessions.push(newSession)

                    that.stats.extendsCreatedOk++
                    that.stats.noMoreSlotsHitsResolved++
                    that.eimt('noMoreSlotsHitsResolved')

                    const sessionsInUse = that.sessions.filter(session => session.inUse === true && session.isExtension === true)
                    if (sessionsInUse.length > that.stats.extendsPeak) that.stats.extendsPeak = sessionsInUse.length

                    Object.assign(newSession.session, {
                        that: that,
                        newSession: newSession,
                        done: function () {
                            const ix = that.sessions.findIndex(session => {
                                return session.session.session.GUID === this.newSession.session.session.GUID
                            })
                            that.sessions[ix].session.disconnect()

                            that.sessions.splice(ix, 1)

                            that.extensionInUse--

                            that.stats.extendsDone++

                            that.stats.extendsRemoved++
                        }
                    })

                    session.on('disconnect', function () {
                        this.that.sessions.splice(this.ix, 1)
                        that.stats.remoteDisconnects++
                        that.emit('remoteDisconnects')
                        that.extensionInUse--
                        that.stats.extendsRemoved++
                    })

                    that.hidePropsInObject(newSession)

                    that.extensionInUse++

                    resolve(newSession.session)
                }
            }, noMoreHitsTimeout)
        })
    },

    getStatus: function (that, formatNumbers = false) {
        const sessionsInUse = that.sessions.filter(session => session.inUse === true && session.isExtension === false)
        const sessionsExtended = that.sessions.filter(session => session.isExtension === true && session.inUse === true)
        const sessionsTotal = that.sessions.length
        const extensions = that.extension
        const size = that.size

        return {
            GUID: that.guid,
            host: that.host,
            port: that.port,
            username: that.username,
            options: that.options,
            initialized: that.guid !== '',
            size: size,
            extensions: extensions,
            poolOptions: that.poolOptions,
            sessionsTotal: sessionsTotal,
            sessionsExtendedInUse: sessionsExtended.length,
            sessionsInUse: sessionsInUse.length,
            stats: formatNumbers === false
                   ? that.stats
                   : {
                    sessionsCreatedOk: utils.formatNumber(that.stats.sessionsCreatedOk),
                    sessionsCreatedInError: utils.formatNumber(that.stats.sessionsCreatedInError),
                    sessionsPeak: utils.formatNumber(that.stats.sessionsPeak),
                    sessionsDone: utils.formatNumber(that.stats.sessionsDone),
                    extendsCreatedOk: utils.formatNumber(that.stats.extendsCreatedOk),
                    extendsCreatedWithRetry: utils.formatNumber(that.stats.extendsCreatedWithRetry),
                    extendsCreatedInError: utils.formatNumber(that.stats.extendsCreatedInError),
                    extendsRemoved: utils.formatNumber(that.stats.extendsRemoved),
                    extendsPeak: utils.formatNumber(that.stats.extendsPeak),
                    extendsDone: utils.formatNumber(that.stats.extendsDone),
                    extendsDynamicDone: utils.formatNumber(that.stats.extendsDynamicDone),
                    extendsDynamicReused: utils.formatNumber(that.stats.extendsDynamicReused),
                    extendsDynamicRemoved: utils.formatNumber(that.stats.extendsDynamicRemoved),
                    noMoreSlotsHits: utils.formatNumber(that.stats.noMoreSlotsHits),
                    noMoreSlotsHitsResolved: utils.formatNumber(that.stats.noMoreSlotsHitsResolved),
                    timeoutExpired: utils.formatNumber(that.stats.timeoutExpired),
                    remoteDisconnects: utils.formatNumber(that.stats.remoteDisconnects),
                }
        }
    },

    resetStatus: function (that) {
        that.stats.sessionsCreatedOk = 0
        that.stats.sessionsCreatedInError = 0
        that.stats.sessionsPeak = 0
        that.stats.sessionsDone = 0

        that.stats.extendsCreatedOk = 0
        that.stats.extendsCreatedWithRetry = 0
        that.stats.extendsCreatedInError = 0
        that.stats.extendsRemoved = 0
        that.stats.extendsPeak = 0
        that.stats.extendsDone = 0

        that.stats.noMoreSlotsHits = 0
        that.stats.noMoreSlotsHitsResolved = 0
        that.stats.timeoutExpired = 0
        that.stats.remoteDisconnects = 0

        that.stats.extendsDynamicDone = 0
        that.stats.extendsDynamicReused = 0
        that.stats.extendsDynamicRemoved = 0
    },

    devOps: {
        _getDevOpsSession: async function (that, timeout = 0) {
            if (Object.keys(that.session).length === 0 || (that.session.loggedIn && that.session.loggedIn === false)) {
                throw new Error(errors.POOL_NOT_INITIALIZED + 'pool not initialized')
            }

            if (that.sessionInUse === true) {
                if (timeout === 0) {
                    throw new Error(errors.POOL_DEVOPS_SESSION_IN_USE + 'devOps session inUse')

                } else {
                    const startTime = Date.now()

                    while ((Date.now() - startTime) < timeout) {
                        if (that.sessionInUse === false) {
                            break
                        }

                        await utils.sleep(that.devOpsProcessRetryDelay)
                        // devOpsProcessRetryDelay
                    }

                    if (that.sessionInUse === true) {
                        throw new Error(errors.POOL_DEVOPS_SESSION_IN_USE + 'timeout expired while getting a devOps session')
                    }
                }
            }

            that.sessionInUse = true

            return that.session
        },

        getServerStats: async function (that) {
            if (Object.keys(that.session).length === 0 || (that.session.loggedIn && that.session.loggedIn === false)) {
                throw new Error(errors.POOL_NOT_INITIALIZED + 'pool not initialized')
            }

            let session

            try {
                session = await that._getDevOpsSession(that.devOpsCallTimeout)
                const res = await session._staticPool._getPoolStats()

                res.forEach(stats => {
                    const session = that.sessions.find(poolSession => {
                        return stats.pid === poolSession.session.process.pid
                    })

                    stats.callsCounter = session ? session.callsCounter : 0
                })

                session.done()

                return res

            } catch (err) {
                try {
                    session.done()
                } catch (err) {
                    throw new Error(err.message)
                }

                throw new Error(err.message)
            }
        },

        setLogLevel: async function (that, logLevel) {
            return new Promise(async (resolve, reject) => {
                let session

                try {
                    session = await that._getDevOpsSession(that.devOpsCallTimeout)
                    await session._staticPool._changeServerSetting('logLevel', logLevel)

                    session.done()

                    resolve()

                } catch (err) {
                    try {
                        session.done()
                    } catch (err) {
                    }

                    reject(err)
                }
            })
        },

        setDumpResponse: async function (that, value) {
            return new Promise(async (resolve, reject) => {
                let session

                try {
                    session = await that._getDevOpsSession(that.devOpsCallTimeout)
                    await session._staticPool._changeServerSetting('dumpResponse', value)

                    session.done()

                    resolve()

                } catch (err) {
                    try {
                        session.done()
                    } catch (err) {
                    }

                    reject(err)
                }
            })
        },

        setDumpRequest: async function (that, value) {
            return new Promise(async (resolve, reject) => {
                let session

                try {
                    session = await that._getDevOpsSession(that.devOpsCallTimeout)
                    await session._staticPool._changeServerSetting('dumpRequest', value)

                    session.done()

                    resolve()

                } catch (err) {
                    try {
                        session.done()
                    } catch (err) {
                    }

                    reject(err)
                }
            })
        },

        setStats: async function (that, value) {
            return new Promise(async (resolve, reject) => {
                let session

                try {
                    session = await that._getDevOpsSession(that.devOpsCallTimeout)
                    await session._staticPool._changeServerSetting('stats', value)

                    session.done()

                    resolve()

                } catch (err) {
                    try {
                        session.done()
                    } catch (err) {
                    }

                    reject(err)
                }
            })
        },

        setErrorDump: async function (that, value) {
            return new Promise(async (resolve, reject) => {
                let session

                try {
                    session = await that._getDevOpsSession(that.devOpsCallTimeout)
                    await session._staticPool._changeServerSetting('errorDump', value)

                    session.done()

                    resolve()

                } catch (err) {
                    try {
                        session.done()
                    } catch (err) {
                    }

                    reject(err)
                }
            })
        },

        setIdleTimeout: async function (that, timeout) {
            return new Promise(async (resolve, reject) => {
                let session

                try {
                    session = await that._getDevOpsSession(that.devOpsCallTimeout)
                    await session._staticPool._changeServerSetting('idleTimeout', timeout)

                    session.done()

                    resolve()

                } catch (err) {
                    try {
                        session.done()
                    } catch (err) {
                    }

                    reject(err)
                }
            })
        },

        resetSettings: async function (that) {
            return new Promise(async (resolve, reject) => {
                let session

                try {
                    session = await that._getDevOpsSession(that.devOpsCallTimeout)
                    await session._staticPool._changeServerSetting('RESET_SETTINGS', 0)

                    session.done()

                    resolve()

                } catch (err) {
                    try {
                        session.done()
                    } catch (err) {
                    }

                    reject(err)
                }
            })
        },

        resetServerStats: async function (that) {
            return new Promise(async (resolve, reject) => {
                let session

                try {
                    session = await that._getDevOpsSession(that.devOpsCallTimeout)
                    await session._staticPool._changeServerSetting('RESET_SERVER_STATS', 0)

                    session.done()

                    resolve()

                } catch (err) {
                    try {
                        session.done()
                    } catch (err) {
                    }

                    reject(err)
                }
            })
        },

        addProcessToPool: async function (that, GUID, pid) {
            return new Promise(async (resolve, reject) => {
                let session

                try {
                    session = await that._getDevOpsSession(that.devOpsCallTimeout)
                    await session._staticPool._addProcessToPool(GUID, pid)

                    session.done()

                    resolve()

                } catch (err) {
                    try {
                        session.done()
                    } catch (err) {
                    }

                    reject(err)
                }
            })
        },

        removeProcessFromPool: async function (that, GUID, pid) {
            return new Promise(async (resolve, reject) => {
                let session

                try {
                    session = await that._getDevOpsSession(that.devOpsCallTimeout)
                    await session._staticPool._removeProcessFromPool(GUID, pid)

                    session.done()

                    resolve()

                } catch (err) {
                    try {
                        session.done()
                    } catch (err) {
                    }

                    reject(err)
                }
            })
        }
    }
}
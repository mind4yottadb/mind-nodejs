/*###############################################################
#                                                               #
# Copyright (c) 2026 DnaSoft BV and/or its subsidiaries.        #
# All rights reserved.                                          #
#                                                               #
#   This source code contains the intellectual property         #
#   of its copyright holder(s), and is made available           #
#   under a license.  If you do not know the terms of           #
#   the license, please stop and do not read further.           #
#                                                               #
###############################################################*/

const pool = require('./pool')
const Session = require('./session')
const utils = require('./utils')
const {formatNumber} = require('../../../js/utils')
const dump = require('./dumpToDisk')
const profiles = require('./profiles')

const process = require('process')
const {dumpRecord} = require("./dumpToDisk");

let startTime
let lastSessionsPerSec = 0
let currentSlot = 0
let currentSlotObj = {}

process.on('SIGINT', () => {
    const endTime = Date.now()

    console.log('ctrl-c detected')

    if (!startTime) {
        process.exit(0)
    }

    // compute time difference
    const diff = new Date("1970-01-01T00:00:00Z")
    diff.setMilliseconds(endTime.valueOf() - startTime.valueOf())

    const duration = utils.dumpTime(diff)
    const startTimeAsDate = new Date(startTime)
    const endTimeAsDate = new Date(endTime)
    const status = (pool.pool.getStatus(true))

    status.stats.sessionsPerSec = lastSessionsPerSec.toFixed(0)

    console.log('Start time:\t\t\t' + startTimeAsDate.toTimeString())
    console.log('End time:\t\t\t' + endTimeAsDate.toTimeString())
    console.log('Duration:\t\t\t' + duration)
    console.log('\nParameters:')
    console.log(utils.params)

    console.log('\nStatus:')
    console.dir(status, {depth: 20})

    dump.dumpReport(JSON.stringify(status, null, 2))

    process.exit(0)
})

const start = async (profile) => {
    // profile can be either a string or a number
    // The number is the index in the profiles array
    // The string is the profile name

    profiles.init()

    if (typeof profile === 'undefined') {
        console.error('provide profile name, index or --list-profiles...')
        console.log()
        process.exit(1)

    } else {
        const numTest = parseInt(profile)
        if (!isNaN(numTest)) {
            profile = numTest

        } else if (typeof profile !== 'string' && typeof profile !== 'number') {
            console.error('Profile parameter has wrong datatype')
            console.log()
            process.exit(1)
        }

        if (typeof profile === 'number') {
            if (profile > profiles.profiles.length - 1) {
                console.error('Profile index not valid')
                console.log()
                process.exit(1)

            } else {
                utils.params = profiles.profiles[profile]
            }
        } else {
            if (profile === '--list-profiles') {
                profiles.profiles.forEach((profile) => {
                    console.log(profile.name + '\t' + profile.description)
                })

                console.log()
                process.exit(0)
            }

            const pro = profiles.profiles.findIndex((p) => p.name === profile)

            if (pro === -1) {
                console.error('Profile name not found')
                console.log()
                process.exit(1)

            } else {
                utils.params = profiles.profiles[pro]
            }
        }
    }

    Object.assign(utils.params, profiles.params)

    // setup the disk dumping if needed
    if (utils.params.dumpToDisk.enabled === true) dump.init()

    // display splash screen
    const now = new Date()
    console.log('Using profile: \nName:\t\t' + utils.params.name)
    console.log('Description:\t' + utils.params.description)
    console.log()
    console.log(now.toDateString(), '', now.toTimeString())
    console.log('Dump to screen: ', utils.params.dumpTotals)
    console.log('Dump to disk: ', utils.params.dumpToDisk.enabled)
    console.log('Retention: ' + utils.params.pool.extensionDynamicTime / 60 + ' minutes')
    if (utils.params.dumpToDisk.enabled === true) {
        // display filename
        console.log('Filename: ', dump.filename)
    }
    console.log('Port:', utils.params.pool.port)

    console.log('\nSteps:', utils.params.slots.length)
    utils.params.slots.forEach((slot, ix) => {
        console.log('Step ' + (ix + 1) + ": " + slot.name.padEnd(20) + '\tDuration: ' + slot.duration + ' minutes ')
        //console.log()
    })
    console.log()

    // initialize the pool
    console.log('Pool init...')
    await pool.init(utils.params.pool.port, utils.params.pool.size, utils.params.pool.extension, {
        extensions: {
            dynamicMode: {
                retainTime: utils.params.pool.extensionDynamicTime
            }
        }
    })
    console.log('Pool OK\n\n')
    console.log('Starting sequencer...\n')

    // dump header if needed
    if (utils.params.dumpTotals === true && utils.params.dumpTotalsAsObject === false) {
        console.log('\nTimestamp totSessions / sessionsInUse / maxSessions / extensions ( extensionsInError )\n')
    }

    startTime = Date.now()

    // mount event handlers
    pool.pool.on('noMoreSlotsHits', () => {
        console.log('noMoreSlotsHits')
    })

    pool.pool.on('noMoreSlotsHitsResolved', () => {
        console.log('noMoreSlotsHitsResolved')
    })

    let previousSessions = 0

    // set up interval dumper
    if (utils.params.dumpTotals === true || utils.params.dumpToDisk.enabled === true) {
        setInterval(async () => {
            // dump to screen
            if (utils.params.dumpTotals === true) {
                const status = pool.pool.getStatus()

                if (utils.params.dumpTotalsAsObject === true) {
                    console.log(status)

                } else {
                    const now = new Date()
                    const nowFormatted = now.toTimeString().split(' ')[0]
                    const sessionsInUse = pool.pool.sessions.filter(session => session.inUse === true && session.isExtension === false)

                    lastSessionsPerSec = (status.stats.sessionsCreatedOk - previousSessions) / (60 * utils.params.dumpTotalsDelay)
                    previousSessions = status.stats.sessionsCreatedOk
                    console.log(nowFormatted + ':', status.stats.sessionsCreatedOk.toLocaleString().replaceAll('.', ','), '/', sessionsInUse.length, '/', status.stats.sessionsPeak, '/', status.stats.extendsCreatedOk.toLocaleString().replaceAll('.', ','), '(', status.stats.extendsCreatedInError, '),', '  Sessions / sec: ', lastSessionsPerSec.toFixed(0))
                }
            }

            // dump to disk
            if (utils.params.dumpToDisk.enabled === true) {
                dump.dumpRecord(currentSlotObj)
            }
        }, 60000 * utils.params.dumpTotalsDelay)
    }

    // start the main loop
    await mainLoop()
}

const mainLoop = async function (slot) {
    while (true) {

        currentSlotObj = utils.params.slots[currentSlot]
        await _singleShot(currentSlotObj)

        currentSlot++

        if (currentSlot === utils.params.slots.length) {
            currentSlot = 0
        }
    }
}

const _singleShot = async function (params = {}) {
    // loop here for the total duration of the slot
    let minutesCounter = 0

    console.log('Executing slot: ' + params.name + ' using:')
    console.dir(params)
    while (minutesCounter < params.duration) {
        for (let i = 0; i < params.mainLoopThreads; i++) {
            const session = new Session()

            session.run(params)

            await utils.sleep(params.session.initDelay)

        }

        await utils.sleep(60000 * params.mainLoopDelay)

        minutesCounter += params.mainLoopDelay + (params.mainLoopThreads * params.session.initDelay / 1000 / 60)
    }
    console.log('Slot execution completed...')
    console.log('*****************************\n')
}

start(process.argv[2])

module.exports.start = start

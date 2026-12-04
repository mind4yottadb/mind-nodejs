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

const process = require('process')

let startTime
let lastSessionsPerSec = 0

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

    process.exit(0)
})

const start = async (params = {}) => {
    // merge incoming params
    utils.params = {...utils.params, ...params}

    console.log('Pool init...')
    await pool.init(utils.params.pool.size, utils.params.pool.extension, {
        extensions: {
            dynamicMode: {
                retainTime: utils.params.pool.extensionDynamicTime
            }
        }
    })
    console.log('Pool OK')

    console.log('\nTimestamp totSessions / sessionsInUse / maxSessions / extensions ( extensionsInError )\n')

    startTime = Date.now()

    pool.pool.on('noMoreSlotsHits', () => {
        console.log('noMoreSlotsHits')
    })

    pool.pool.on('noMoreSlotsHitsResolved', () => {
        console.log('noMoreSlotsHitsResolved')
    })

    let previousSessions = 0

    if (utils.params.dumpTotals === true) {
        setInterval(async () => {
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

        }, 60000 * utils.params.dumpTotalsDelay)
    }

    if (utils.params.singleShot === false) {
        let counter = 0

        while (true) {
            console.log('counter: ', counter)

            if (counter < 2) {
                await _singleShot()
            }

            await utils.sleep(60000 * utils.params.mainLoopDelay)

            counter++
        }
    } else {
        await _singleShot()

        await utils.sleep(1000 * utils.params.singleShotTimeout)

        console.log(pool.pool.getStatus())

        process.exit()
    }
}

const _singleShot = async function (params = {}) {
    for (let i = 0; i < utils.params.mainLoopThreads; i++) {
        const session = new Session()
        session.run()
        await utils.sleep(utils.params.session.initDelay)
    }
}

start({})

module.exports.start = start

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

const fs = require('fs')

const utils = require('./utils')
const pool = require('./pool')

let prevSession = {
    sessions: 0,
    cpu: {
        uTime: 0,
        sTime: 0
    }
}

const fields = [
    {
        name: 'Timestamp',
        value: ''
    },
    {
        name: 'Slot name',
        value: ''
    },
    {
        name: 'Total processes',
        value: ''
    },
    {
        name: 'Extended processes',
        value: ''
    },
    {
        name: 'All sessions',
        value: ''
    },
    {
        name: 'Extensions only',
        value: ''
    },
    {
        name: 'Sessions / sec',
        value: ''
    },
    {
        name: 'Total VmSize',
        value: ''
    },
    {
        name: 'Total VmHWM',
        value: ''
    },
    {
        name: 'Total CPU ticks',
        value: ''
    },
    {
        name: 'Total CPU utime ticks',
        value: ''
    },
    {
        name: 'Total CPU stime ticks',
        value: ''
    },
]

module.exports = {
    init: function () {
        // adjust path if needed
        this.filename = this.reportFilename = utils.params.dumpToDisk.dir
        if (this.filename.slice(-1) !== '/') {
            this.filename += '/'
            this.reportFilename += '/'
        }

        // create filenames
        const now = new Date()
        const datetime = now.toISOString().replaceAll(':', '-')
        this.filename += utils.params.dumpToDisk.filename + utils.params.name + '_' + datetime + '.' + utils.params.dumpToDisk.extension
        this.reportFilename += utils.params.dumpToDisk.filename + '_' + utils.params.name + '_report_' + datetime + '.txt'

        let recordData = ''

        // create the header string
        fields.forEach(field => {
            recordData += field.name + ', '
        })
        recordData = recordData.slice(0, -2) + '\n'

        //write header
        fs.writeFileSync(this.filename, recordData)
    },

    dumpRecord: async function (slot) {
        // get data
        const status = pool.pool.getStatus()
        const serverStatus = await pool.pool.devOps.getServerStats()
        let memoryUsage = 0
        let memoryUsageHvm = 0
        let cpuUtime = 0
        let cpuStime = 0

        serverStatus.forEach(status => {
            if (status.memory) {
                memoryUsage += status.memory.VmSize
                memoryUsageHvm += status.memory.VmHWM
                cpuUtime += status.cpu.utime
                cpuStime += status.cpu.stime
            }
        })

        // build string
        let recordData = ''

        fields.forEach((field, ix) => {
            switch (ix) {
                case 0:
                    // timestamp
                    recordData += Date.now() + ','
                    break
                case 1:
                    // name
                    recordData += slot.name + ','
                    break
                case 2:
                    // Total processes
                    recordData += status.sessionsTotal + ','
                    break
                case 3:
                    // Extended processes
                    recordData += status.sessionsTotal - status.size + ','
                    break
                case 4:
                    // All sessions
                    recordData += (status.stats.sessionsDone + status.stats.extendsDynamicDone) + ','
                    break
                case 5:
                    // Extensions only
                    recordData += status.stats.extendsDynamicDone + ','
                    break
                case 6:
                    // Sessions / sec
                    recordData += ((status.stats.sessionsDone + status.stats.extendsDynamicDone - prevSession.sessions) / (60 * utils.params.dumpTotalsDelay)).toFixed(0) + ','
                    break
                case 7:
                    // Total VM
                    recordData += memoryUsage + ','
                    break
                case 8:
                    // Total physical memory allocated
                    recordData += memoryUsageHvm + ','
                    break
                case 9:
                    // Total cpu time
                    recordData += ((cpuStime + cpuUtime) - (prevSession.cpu.uTime + prevSession.cpu.sTime)) + ','
                    break
                case 10:
                    // Total cpu utime
                    recordData += (cpuUtime - prevSession.cpu.uTime) + ','
                    break
                case 11:
                    // Total cpu stime
                    recordData += (cpuStime - prevSession.cpu.sTime) + ','
                    break
            }
        })

        if ((cpuStime - prevSession.cpu.sTime) >= 0) {
            // write data
            try {
                fs.appendFileSync(this.filename, recordData + '\n')
            } catch (err) {
            }
        }

        prevSession.sessions = status.stats.sessionsDone + status.stats.extendsDynamicDone
        prevSession.cpu.uTime = cpuUtime
        prevSession.cpu.sTime = cpuStime

    },

    dumpReport: function (report) {
        //write report
        fs.writeFileSync(this.reportFilename, report)
    },

    filename: '',
    reportFilename: '',
}



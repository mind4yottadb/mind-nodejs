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

let prevSessions = 0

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
        name: 'Delta sessions',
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

    dumpRecord: function (slot) {
        // get data
        const status = pool.pool.getStatus()

        // build string
        let recordData = ''

        fields.forEach((field, ix) => {
            switch (ix) {
                case 0:
                    recordData += Date.now() + ','
                    break
                case 1:
                    recordData += slot.name + ','
                    break
                case 2:
                    recordData += status.sessionsTotal + ','
                    break
                case 3:
                    recordData += status.sessionsTotal - status.size + ','
                    break
                case 4:
                    recordData += (status.stats.sessionsDone + status.stats.extendsDynamicDone) + ','
                    break
                case 5:
                    recordData += status.stats.extendsDynamicDone + ','
                    break
                case 6:
                    recordData += ((status.stats.sessionsDone + status.stats.extendsDynamicDone - prevSessions) / (60 * utils.params.dumpTotalsDelay)) + ','
                    break
            }
        })

        prevSessions = status.stats.sessionsDone + status.stats.extendsDynamicDone

        // write data
        fs.appendFileSync(this.filename, recordData + '\n')
    },

    dumpReport: function (report) {
        //write report
        fs.writeFileSync(this.reportFilename, report)
    },

    filename: '',
    reportFilename: '',
}



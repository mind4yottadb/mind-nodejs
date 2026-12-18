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

let filename = ''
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
        name: 'Total sessions',
        value: ''
    },
    {
        name: 'Delta sessions',
        value: ''
    },
]

module.exports = {
    init: function () {
        // open files
        this.filename = utils.params.dumpToDisk.dir
        if (this.filename.slice(-1) !== '/') {
            this.filename += '/'
        }

        this.filename += utils.params.dumpToDisk.filename + '_' + Date.now() + '.' + utils.params.dumpToDisk.extension

        let recordData = ''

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
                    recordData += status.stats.sessionsCreatedOk + ','
                    break
                case 5:
                    recordData += status.stats.sessionsCreatedOk - prevSessions + ','
                    break
            }
        })

        prevSessions = status.stats.sessionsCreatedOk
        // write data
        fs.appendFileSync(this.filename, recordData + '\n')
    },

    filename: ''
}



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

const Burst = require('./burst')
const utils = require('./utils')

class Session {
    run = async function (params) {
        for (let ix = params.session.bustsSize.min; ix < params.session.bustsSize.max; ix++) {
            const burst = new Burst()

            await burst.run(params)

            const delay = (utils.getRandom(params.session.distance.min, params.session.distance.max))

            if (utils.params.logging === true) {
                console.log('sleeping...' + delay)
            }

            await utils.sleep(delay * 1000)
        }
    }
}

module.exports = Session
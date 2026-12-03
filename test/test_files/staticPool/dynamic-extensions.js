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

const {expect} = require("chai");
const {createYdbInstance, sleep} = require("../../utils.cjs");
const mindServer = require("../../../js");

describe("Pool static: dynamic extensions", async () => {
    it("temp test", async () => {
        const pool = new mindServer.staticPool(2, 2, {
            extensions: {
                dynamicMode: {
                    retainTime: 5
                }
            }
        })

        await pool.create('127.0.0.1', 10000, 'admin', 'admin', {})

        const sessions = []

        sessions[0] = await pool.getSession()
        sessions[1] = await pool.getSession()

        sessions[2] = await pool.getSession()
        await sleep(1000)
        sessions[2].done()

        sessions[3] = await pool.getSession()
        await sleep(1000)
        sessions[3].done()

        sessions[3] = await pool.getSession()
        await sleep(1000)
        sessions[3].done()

        sessions[3] = await pool.getSession()
        await sleep(1000)
        sessions[3].done()

        await sleep(20000)

    })
})
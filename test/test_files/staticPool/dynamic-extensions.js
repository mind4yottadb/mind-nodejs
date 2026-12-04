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
    describe("Extra statistic counters", async () => {
        it("one ext, short reuse", async () => {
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
            await sleep(100)
            sessions[2].done()

            sessions[3] = await pool.getSession()
            await sleep(100)
            sessions[3].done()

            sessions[3] = await pool.getSession()
            await sleep(100)
            sessions[3].done()

            sessions[3] = await pool.getSession()
            await sleep(100)
            sessions[3].done()

            const statusBefore = pool.getStatus()
            expect(statusBefore.stats.extendsDynamicRemoved).to.equal(0)
            expect(statusBefore.stats.extendsDynamicReused).to.equal(3)
            expect(statusBefore.stats.extendsDynamicDone).to.equal(4)

            await sleep(10000)

            const statusAfter = pool.getStatus()
            expect(statusAfter.stats.extendsDynamicRemoved).to.equal(1)
        })

        it("one ext, medium reuse", async () => {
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
            await sleep(500)
            sessions[2].done()

            sessions[3] = await pool.getSession()
            await sleep(500)
            sessions[3].done()

            sessions[3] = await pool.getSession()
            await sleep(500)
            sessions[3].done()

            sessions[3] = await pool.getSession()
            await sleep(500)
            sessions[3].done()

            sessions[3] = await pool.getSession()
            await sleep(500)
            sessions[3].done()

            sessions[3] = await pool.getSession()
            await sleep(500)
            sessions[3].done()

            sessions[3] = await pool.getSession()
            await sleep(500)
            sessions[3].done()

            const statusBefore = pool.getStatus()
            expect(statusBefore.stats.extendsDynamicRemoved).to.equal(0)
            expect(statusBefore.stats.extendsDynamicReused).to.equal(6)
            expect(statusBefore.stats.extendsDynamicDone).to.equal(7)

            await sleep(7000)

            const statusAfter = pool.getStatus()
            expect(statusAfter.stats.extendsDynamicRemoved).to.equal(1)
        })

        it("one ext, longer reuse", async () => {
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

            for (let ix = 0; ix < 24; ix++) {
                sessions[3] = await pool.getSession()
                await sleep(100)
                sessions[3].done()
            }

            const statusBefore = pool.getStatus()
            expect(statusBefore.stats.extendsDynamicRemoved).to.equal(0)
            expect(statusBefore.stats.extendsDynamicReused).to.equal(24)
            expect(statusBefore.stats.extendsDynamicDone).to.equal(25)

            await sleep(7000)

            const statusAfter = pool.getStatus()
            expect(statusAfter.stats.extendsDynamicRemoved).to.equal(1)
        })

        it("two ext, short reuse", async () => {
            const pool = new mindServer.staticPool(2, 2, {
                extensions: {
                    dynamicMode: {
                        retainTime: 3
                    }
                }
            })

            await pool.create('127.0.0.1', 10000, 'admin', 'admin', {})

            const sessions = []

            sessions[0] = await pool.getSession()
            sessions[1] = await pool.getSession()

            sessions[2] = await pool.getSession()
            sessions[3] = await pool.getSession()
            await sleep(100)
            sessions[2].done()
            sessions[3].done()

            sessions[2] = await pool.getSession()
            sessions[3] = await pool.getSession()
            await sleep(100)
            sessions[2].done()
            sessions[3].done()

            sessions[2] = await pool.getSession()
            sessions[3] = await pool.getSession()
            await sleep(100)
            sessions[2].done()
            sessions[3].done()

            const statusBefore = pool.getStatus()
            expect(statusBefore.stats.extendsDynamicRemoved).to.equal(0)
            expect(statusBefore.stats.extendsDynamicReused).to.equal(4)
            expect(statusBefore.stats.extendsDynamicDone).to.equal(6)

            await sleep(7000)

            const statusAfter = pool.getStatus()
            expect(statusAfter.stats.extendsDynamicRemoved).to.equal(2)

        })

        it("two ext, longer reuse", async () => {
            const pool = new mindServer.staticPool(2, 2, {
                extensions: {
                    dynamicMode: {
                        retainTime: 3
                    }
                }
            })

            await pool.create('127.0.0.1', 10000, 'admin', 'admin', {})

            const sessions = []

            sessions[0] = await pool.getSession()
            sessions[1] = await pool.getSession()

            for (let ix = 0; ix < 24; ix++) {
                sessions[2] = await pool.getSession()
                sessions[3] = await pool.getSession()
                await sleep(100)
                sessions[2].done()
                sessions[3].done()
            }

            const statusBefore = pool.getStatus()
            expect(statusBefore.stats.extendsDynamicRemoved).to.equal(0)
            expect(statusBefore.stats.extendsDynamicReused).to.equal(46)
            expect(statusBefore.stats.extendsDynamicDone).to.equal(48)

            await sleep(10000)

            const statusAfter = pool.getStatus()
            expect(statusAfter.stats.extendsDynamicRemoved).to.equal(2)

        })
    })
})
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

const {exit} = require('process')
const {expect} = require("chai");
const {createYdbInstance, sleep} = require("../../utils.cjs");
const mindServer = require("../../../js");

describe("getStatus()", async () => {
    it("check info fields", async function () {
        const pool = new mindServer.staticPool(2)
        await pool.create('127.0.0.1', 10000, 'admin', 'admin')

        const status = await pool.getStatus()

        expect(typeof status.GUID).to.have.string('string')
        expect(status.GUID.length).to.be.equal(36)

        expect(status.host).to.have.string('127.0.0.1')
        expect(status.port).to.be.equal(10000)
        expect(status.username).to.have.string('admin')
        expect(typeof status.options).to.have.string('object')
        expect(status.initialized).to.be.true

        pool.destroy()
    });

    it("check info fields for not initialized", async function () {
        const pool = new mindServer.staticPool(2)
        //await pool.create('127.0.0.1', 10000, 'admin', 'admin')

        const status = await pool.getStatus()

        expect(status.GUID).to.have.string('')
        expect(status.host).to.have.string('')
        expect(status.port).to.be.equal(0)
        expect(typeof status.options).to.have.string('object')
        expect(status.initialized).to.be.false
    });

    it("check size fields 1", async function () {
        const pool = new mindServer.staticPool(2)
        await pool.create('127.0.0.1', 10000, 'admin', 'admin')

        const status = await pool.getStatus()

        expect(status.size).to.be.equal(2)
        expect(status.extensions).to.be.equal(0)
        expect(status.sessionsTotal).to.be.equal(2)
        expect(status.sessionsExtendedInUse).to.be.equal(0)
        expect(status.sessionsInUse).to.be.equal(0)

        pool.destroy()
    });

    it("check size fields 2", async function () {
        const pool = new mindServer.staticPool(5, 3)
        await pool.create('127.0.0.1', 10000, 'admin', 'admin')

        const status = await pool.getStatus()

        expect(status.size).to.be.equal(5)
        expect(status.extensions).to.be.equal(3)
        expect(status.sessionsTotal).to.be.equal(5)
        expect(status.sessionsExtendedInUse).to.be.equal(0)
        expect(status.sessionsInUse).to.be.equal(0)

        pool.destroy()
    });

    it("check stats", async function () {
        const pool = new mindServer.staticPool(5, 3)
        await pool.create('127.0.0.1', 10000, 'admin', 'admin')

        const status = await pool.getStatus()

        expect(status.stats.sessionsCreatedOk).to.be.equal(0)
        expect(status.stats.sessionsCreatedInError).to.be.equal(0)
        expect(status.stats.sessionsPeak).to.be.equal(0)
        expect(status.stats.sessionsDone).to.be.equal(0)
        expect(status.stats.extendsCreatedOk).to.be.equal(0)
        expect(status.stats.extendsCreatedInError).to.be.equal(0)
        expect(status.stats.extendsRemoved).to.be.equal(0)
        expect(status.stats.extendsPeak).to.be.equal(0)
        expect(status.stats.extendsDone).to.be.equal(0)
        expect(status.stats.noMoreSlotsHits).to.be.equal(0)
        expect(status.stats.noMoreSlotsHitsResolved).to.be.equal(0)
        expect(status.stats.timeoutExpired).to.be.equal(0)
        expect(status.stats.remoteDisconnects).to.be.equal(0)
        expect(status.stats.extendsDynamicDone).to.be.equal(0)
        expect(status.stats.extendsDynamicReused).to.be.equal(0)
        expect(status.stats.extendsDynamicRemoved).to.be.equal(0)

        pool.destroy()
    });

    it("check stats with formatted numbers: verify type", async function () {
        const pool = new mindServer.staticPool(5, 3)
        await pool.create('127.0.0.1', 10000, 'admin', 'admin')

        const status = await pool.getStatus(true)

        expect(typeof status.stats.sessionsCreatedOk).to.be.equal('string')
        expect(typeof status.stats.sessionsCreatedInError).to.be.equal('string')
        expect(typeof status.stats.sessionsPeak).to.be.equal('string')
        expect(typeof status.stats.sessionsDone).to.be.equal('string')
        expect(typeof status.stats.extendsCreatedOk).to.be.equal('string')
        expect(typeof status.stats.extendsCreatedInError).to.be.equal('string')
        expect(typeof status.stats.extendsRemoved).to.be.equal('string')
        expect(typeof status.stats.extendsPeak).to.be.equal('string')
        expect(typeof status.stats.extendsDone).to.be.equal('string')
        expect(typeof status.stats.noMoreSlotsHits).to.be.equal('string')
        expect(typeof status.stats.noMoreSlotsHitsResolved).to.be.equal('string')
        expect(typeof status.stats.timeoutExpired).to.be.equal('string')
        expect(typeof status.stats.remoteDisconnects).to.be.equal('string')
        expect(typeof status.stats.extendsDynamicDone).to.be.equal('string')
        expect(typeof status.stats.extendsDynamicReused).to.be.equal('string')
        expect(typeof status.stats.extendsDynamicRemoved).to.be.equal('string')

        pool.destroy()
    });

    it("check stats with formatted numbers: verify formatting", async function () {
        const pool = new mindServer.staticPool(5, 3)
        await pool.create('127.0.0.1', 10000, 'admin', 'admin')

        pool.stats.sessionsCreatedOk = 123456
        pool.stats.sessionsCreatedInError = 123456
        pool.stats.sessionsPeak = 123456
        pool.stats.sessionsDone = 123456
        pool.stats.extendsCreatedOk = 123456
        pool.stats.extendsCreatedInError = 123456

        pool.stats.extendsRemoved = 123456
        pool.stats.extendsPeak = 123456
        pool.stats.extendsDone = 123456
        pool.stats.noMoreSlotsHits = 123456
        pool.stats.noMoreSlotsHitsResolved = 123456
        pool.stats.timeoutExpired = 123456
        pool.stats.remoteDisconnects = 123456

        pool.stats.extendsDynamicDone = 654321
        pool.stats.extendsDynamicReused = 654321
        pool.stats.extendsDynamicRemoved = 654321

        const status = await pool.getStatus(true)

        expect(status.stats.sessionsCreatedOk).to.be.equal('123,456')
        expect(status.stats.sessionsCreatedInError).to.be.equal('123,456')
        expect(status.stats.sessionsPeak).to.be.equal('123,456')
        expect(status.stats.sessionsDone).to.be.equal('123,456')
        expect(status.stats.extendsCreatedOk).to.be.equal('123,456')
        expect(status.stats.extendsCreatedInError).to.be.equal('123,456')
        expect(status.stats.extendsRemoved).to.be.equal('123,456')
        expect(status.stats.extendsPeak).to.be.equal('123,456')
        expect(status.stats.extendsDone).to.be.equal('123,456')
        expect(status.stats.noMoreSlotsHits).to.be.equal('123,456')
        expect(status.stats.noMoreSlotsHitsResolved).to.be.equal('123,456')
        expect(status.stats.timeoutExpired).to.be.equal('123,456')
        expect(status.stats.extendsDynamicDone).to.be.equal('654,321')
        expect(status.stats.extendsDynamicReused).to.be.equal('654,321')
        expect(status.stats.extendsDynamicRemoved).to.be.equal('654,321')

        pool.destroy()
    });
})

describe("resetStatus()", async () => {
    it("populate, verify, reset, verify", async function () {
        const pool = new mindServer.staticPool(5, 3)
        await pool.create('127.0.0.1', 10000, 'admin', 'admin')

        pool.stats.sessionsCreatedOk = 123456
        pool.stats.sessionsCreatedInError = 123456
        pool.stats.sessionsPeak = 123456
        pool.stats.sessionsDone = 123456
        pool.stats.extendsCreatedOk = 123456
        pool.stats.extendsCreatedInError = 123456

        pool.stats.extendsRemoved = 123456
        pool.stats.extendsPeak = 123456
        pool.stats.extendsDone = 123456
        pool.stats.noMoreSlotsHits = 123456
        pool.stats.noMoreSlotsHitsResolved = 123456
        pool.stats.timeoutExpired = 123456
        pool.stats.remoteDisconnects = 123456

        pool.stats.extendsDynamicDone = 654321
        pool.stats.extendsDynamicReused = 654321
        pool.stats.extendsDynamicRemoved = 654321

        let status = await pool.getStatus(true)

        expect(status.stats.sessionsCreatedOk).to.be.equal('123,456')
        expect(status.stats.sessionsCreatedInError).to.be.equal('123,456')
        expect(status.stats.sessionsPeak).to.be.equal('123,456')
        expect(status.stats.sessionsDone).to.be.equal('123,456')
        expect(status.stats.extendsCreatedOk).to.be.equal('123,456')
        expect(status.stats.extendsCreatedInError).to.be.equal('123,456')
        expect(status.stats.extendsRemoved).to.be.equal('123,456')
        expect(status.stats.extendsPeak).to.be.equal('123,456')
        expect(status.stats.extendsDone).to.be.equal('123,456')
        expect(status.stats.noMoreSlotsHits).to.be.equal('123,456')
        expect(status.stats.noMoreSlotsHitsResolved).to.be.equal('123,456')
        expect(status.stats.timeoutExpired).to.be.equal('123,456')
        expect(status.stats.remoteDisconnects).to.be.equal('123,456')
        expect(status.stats.extendsDynamicDone).to.be.equal('654,321')
        expect(status.stats.extendsDynamicReused).to.be.equal('654,321')
        expect(status.stats.extendsDynamicRemoved).to.be.equal('654,321')

        pool.resetStatus()

        status = await pool.getStatus()

        expect(status.stats.sessionsCreatedOk).to.be.equal(0)
        expect(status.stats.sessionsCreatedInError).to.be.equal(0)
        expect(status.stats.sessionsPeak).to.be.equal(0)
        expect(status.stats.sessionsDone).to.be.equal(0)
        expect(status.stats.extendsCreatedOk).to.be.equal(0)
        expect(status.stats.extendsCreatedInError).to.be.equal(0)
        expect(status.stats.extendsRemoved).to.be.equal(0)
        expect(status.stats.extendsPeak).to.be.equal(0)
        expect(status.stats.extendsDone).to.be.equal(0)
        expect(status.stats.noMoreSlotsHits).to.be.equal(0)
        expect(status.stats.noMoreSlotsHitsResolved).to.be.equal(0)
        expect(status.stats.timeoutExpired).to.be.equal(0)
        expect(status.stats.remoteDisconnects).to.be.equal(0)
        expect(status.stats.extendsDynamicDone).to.be.equal(0)
        expect(status.stats.extendsDynamicReused).to.be.equal(0)
        expect(status.stats.extendsDynamicRemoved).to.be.equal(0)

        pool.destroy()
    });
})

describe("hidden nodes", async () => {
    it("root", async function () {
        const pool = new mindServer.staticPool(2)
        await pool.create('127.0.0.1', 10000, 'admin', 'admin')

        expect(typeof pool.size).to.have.string('number')
        expect(typeof pool.extension).to.have.string('number')
        expect(typeof pool.extensionInUse).to.have.string('number')
        expect(typeof pool.sessions).to.have.string('object')
        expect(typeof pool.host).to.have.string('string')
        expect(typeof pool.port).to.have.string('number')
        expect(typeof pool.username).to.have.string('string')
        expect(typeof pool.password).to.have.string('string')
        expect(typeof pool.options).to.have.string('object')
        expect(typeof pool.timerTick).to.have.string('boolean')
        expect(typeof pool.stats).to.have.string('object')
        expect(typeof pool.hidePropsInObject).to.have.string('function')

        const newPool = JSON.parse(JSON.stringify(pool))

        expect(typeof newPool.size).to.have.string('undefined')
        expect(typeof newPool.extension).to.have.string('undefined')
        expect(typeof newPool.extensionInUse).to.have.string('undefined')
        expect(typeof newPool.sessions).to.have.string('undefined')
        expect(typeof newPool.host).to.have.string('undefined')
        expect(typeof newPool.port).to.have.string('undefined')
        expect(typeof newPool.username).to.have.string('undefined')
        expect(typeof newPool.password).to.have.string('undefined')
        expect(typeof newPool.options).to.have.string('undefined')
        expect(typeof newPool.timerTick).to.have.string('undefined')
        expect(typeof newPool.stats).to.have.string('undefined')
        expect(typeof newPool.hidePropsInObject).to.have.string('undefined')

        pool.destroy()
    });

    it("devOps", async function () {
        const pool = new mindServer.staticPool(2)
        await pool.create('127.0.0.1', 10000, 'admin', 'admin')

        expect(typeof pool.devOps._getDevOpsSession).to.have.string('function')
        expect(typeof pool.devOps.sessionInUse).to.have.string('boolean')
        expect(typeof pool.devOps.session).to.have.string('object')

        const newPool = JSON.parse(JSON.stringify(pool))

        expect(typeof newPool.devOps._getDevOpsSession).to.have.string('undefined')
        expect(typeof newPool.devOps.sessionInUse).to.have.string('undefined')
        expect(typeof newPool.devOps.session).to.have.string('undefined')

        pool.destroy()
    });

    it("devOps.session", async function () {
        const pool = new mindServer.staticPool(2)
        await pool.create('127.0.0.1', 10000, 'admin', 'admin')

        const session = await pool.getSession()

        expect(typeof session._staticPool).to.have.string('object')
        expect(typeof session.that).to.have.string('object')
        expect(typeof session.ix).to.have.string('number')
        expect(typeof session.hTimer).to.have.string('object')

        const newSession = JSON.parse(JSON.stringify(session))

        expect(typeof newSession._staticPool).to.have.string('undefined')
        expect(typeof newSession.that).to.have.string('undefined')
        expect(typeof newSession.ix).to.have.string('undefined')
        expect(typeof newSession.hTimer).to.have.string('undefined')

        pool.destroy()
    });
})
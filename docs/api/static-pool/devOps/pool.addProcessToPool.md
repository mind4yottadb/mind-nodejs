<!--
###############################################################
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
-->

# pool.devOps.addProcessToPool (GUID, pid)

---

**Type**: method

***Async**: Yes

**Parameters**:

| Name   | Datatype | Optional | Description                                          |
|--------|:--------:|:--------:|------------------------------------------------------|
| `GUID` |  string  |    No    | The GUID of the pool you want to add the process to. |
| `pid`  |  number  |    No    | The process id (pid) you want to add to the pool     |

<br>
**Returns**: `<undefined>`

---

This commands adds a process id (pid) to the pool in the server.

It is used to ensure the getServerStats () method collects statistic data also from newly created extended processes.

---

### EXAMPLES

This will add process 23333 to the current pool.

````js
import mindClient from 'mind-client-js'

const pool = new mindClient.staticPool(20)

await pool.create('127.0.0.1', 10000, 'admin', 'admin')

await pool.devOps.addProcessToPool(pool.guid, 23333)

````

---

[Back](api/staticPool.md)
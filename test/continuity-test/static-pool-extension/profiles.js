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

const profiles = []

const params = {
    logging: false,
    dumpTotals: false,
    dumpTotalsAsObject: true,
    dumpToDisk: {
        enabled: true,
        format: 'csv',
        dir: 'c:/Windows/Temp/mind/',
        filename: 'mind-',
        extension: 'csv'
    },
    dumpTotalsDelay: 1,         // in minutes
}

const templates = [
    {
        pool: {
            size: 5,
            extension: 500,
            extensionDynamicTime: 60 * 2, // seconds
            port: 10000
        },
        slots: [
            {
                name: 'night',
                duration: 180,               // minutes
                mainLoopThreads: 10,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 1500,          // ms
                    bustsSize: {
                        min: 20,
                        max: 80
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 10
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'early morning',
                duration: 60,               // minutes
                mainLoopThreads: 70,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 20,
                        max: 80
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 5
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 10
                    },
                    separation: {           // in ms.
                        min: 10,
                        max: 40
                    },
                },
            },
            {
                name: 'morning',
                duration: 60,               // minutes
                mainLoopThreads: 200,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 20,
                        max: 80
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'late morning',
                duration: 60,               // minutes
                mainLoopThreads: 400,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 75,          // ms
                    bustsSize: {
                        min: 40,
                        max: 120
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 10
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'lunch time',
                duration: 120,               // minutes
                mainLoopThreads: 600,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 30,          // ms
                    bustsSize: {
                        min: 40,
                        max: 90
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 6
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 10
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'after lunch',
                duration: 60,               // minutes
                mainLoopThreads: 350,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 20,
                        max: 50
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'noon',
                duration: 60,               // minutes
                mainLoopThreads: 150,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 250,          // ms
                    bustsSize: {
                        min: 20,
                        max: 50
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'late noon',
                duration: 30,               // minutes
                mainLoopThreads: 400,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 40,
                        max: 90
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'evening',
                duration: 60,               // minutes
                mainLoopThreads: 150,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 20,
                        max: 50
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'late evening',
                duration: 60,               // minutes
                mainLoopThreads: 70,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 75,          // ms
                    bustsSize: {
                        min: 20,
                        max: 50
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
        ]
    },
    {
        pool: {
            size: 5,
            extension: 500,
            extensionDynamicTime: 60 * 10, // seconds
            port: 10000
        },
        slots: [
            {
                name: 'night',
                duration: 180,               // minutes
                mainLoopThreads: 10,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 1500,          // ms
                    bustsSize: {
                        min: 20,
                        max: 80
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 10
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'early morning',
                duration: 60,               // minutes
                mainLoopThreads: 70,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 20,
                        max: 80
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 5
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 10
                    },
                    separation: {           // in ms.
                        min: 10,
                        max: 40
                    },
                },
            },
            {
                name: 'morning',
                duration: 60,               // minutes
                mainLoopThreads: 200,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 20,
                        max: 80
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'late morning',
                duration: 60,               // minutes
                mainLoopThreads: 400,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 75,          // ms
                    bustsSize: {
                        min: 40,
                        max: 120
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 10
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'lunch time',
                duration: 120,               // minutes
                mainLoopThreads: 600,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 30,          // ms
                    bustsSize: {
                        min: 40,
                        max: 90
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 6
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 10
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'after lunch',
                duration: 60,               // minutes
                mainLoopThreads: 350,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 20,
                        max: 50
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'noon',
                duration: 60,               // minutes
                mainLoopThreads: 150,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 250,          // ms
                    bustsSize: {
                        min: 20,
                        max: 50
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'late noon',
                duration: 30,               // minutes
                mainLoopThreads: 400,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 40,
                        max: 90
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'evening',
                duration: 60,               // minutes
                mainLoopThreads: 150,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 20,
                        max: 50
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'late evening',
                duration: 60,               // minutes
                mainLoopThreads: 70,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 75,          // ms
                    bustsSize: {
                        min: 20,
                        max: 50
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
        ]
    },
    {
        pool: {
            size: 5,
            extension: 500,
            extensionDynamicTime: 60 * 20, // seconds
            port: 10000
        },
        slots: [
            {
                name: 'night',
                duration: 180,               // minutes
                mainLoopThreads: 10,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 1500,          // ms
                    bustsSize: {
                        min: 20,
                        max: 80
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 10
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'early morning',
                duration: 60,               // minutes
                mainLoopThreads: 70,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 20,
                        max: 80
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 5
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 10
                    },
                    separation: {           // in ms.
                        min: 10,
                        max: 40
                    },
                },
            },
            {
                name: 'morning',
                duration: 60,               // minutes
                mainLoopThreads: 200,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 20,
                        max: 80
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'late morning',
                duration: 60,               // minutes
                mainLoopThreads: 400,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 75,          // ms
                    bustsSize: {
                        min: 40,
                        max: 120
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 10
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'lunch time',
                duration: 120,               // minutes
                mainLoopThreads: 600,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 300,          // ms
                    bustsSize: {
                        min: 40,
                        max: 90
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 6
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 10
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'after lunch',
                duration: 60,               // minutes
                mainLoopThreads: 350,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 20,
                        max: 50
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'noon',
                duration: 60,               // minutes
                mainLoopThreads: 150,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 250,          // ms
                    bustsSize: {
                        min: 20,
                        max: 50
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'late noon',
                duration: 30,               // minutes
                mainLoopThreads: 400,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 40,
                        max: 90
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'evening',
                duration: 60,               // minutes
                mainLoopThreads: 150,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 20,
                        max: 50
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'late evening',
                duration: 60,               // minutes
                mainLoopThreads: 70,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 75,          // ms
                    bustsSize: {
                        min: 20,
                        max: 50
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
        ]
    },
    {
        pool: {
            size: 5,
            extension: 500,
            extensionDynamicTime: 60 * 30, // seconds
            port: 10000
        },
        slots: [
            {
                name: 'night',
                duration: 180,               // minutes
                mainLoopThreads: 10,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 1500,          // ms
                    bustsSize: {
                        min: 20,
                        max: 80
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 10
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'early morning',
                duration: 60,               // minutes
                mainLoopThreads: 70,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 20,
                        max: 80
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 5
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 10
                    },
                    separation: {           // in ms.
                        min: 10,
                        max: 40
                    },
                },
            },
            {
                name: 'morning',
                duration: 60,               // minutes
                mainLoopThreads: 150,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 20,
                        max: 80
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'late morning',
                duration: 60,               // minutes
                mainLoopThreads: 400,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 75,          // ms
                    bustsSize: {
                        min: 40,
                        max: 120
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 10
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'lunch time',
                duration: 120,               // minutes
                mainLoopThreads: 600,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 50,          // ms
                    bustsSize: {
                        min: 40,
                        max: 90
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 6
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 10
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'after lunch',
                duration: 60,               // minutes
                mainLoopThreads: 350,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 20,
                        max: 50
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'noon',
                duration: 60,               // minutes
                mainLoopThreads: 150,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 250,          // ms
                    bustsSize: {
                        min: 20,
                        max: 50
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'late noon',
                duration: 30,               // minutes
                mainLoopThreads: 400,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 40,
                        max: 90
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'evening',
                duration: 60,               // minutes
                mainLoopThreads: 150,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 150,          // ms
                    bustsSize: {
                        min: 20,
                        max: 50
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
            {
                name: 'late evening',
                duration: 60,               // minutes
                mainLoopThreads: 70,
                mainLoopDelay: 1,           // minutes
                session: {
                    initDelay: 75,          // ms
                    bustsSize: {
                        min: 20,
                        max: 50
                    },
                    distance: {             // is seconds
                        min: 2,
                        max: 8
                    }
                },
                burst: {
                    commandsSize: {
                        min: 3,
                        max: 7
                    },
                    separation: {           // in ms.
                        min: 30,
                        max: 60
                    },
                },
            },
        ]
    },
]

const init = function () {
    for (let ix = 1; ix < templates.length + 1; ix++) {
        for (let iy = 0; iy < 10; iy++) {
            const profileName = 'test_' + ix + '_port_' + iy
            const profileDescription = 'test: ' + ix + ' using port: ' + (10000 + iy)

            let profile = JSON.parse(JSON.stringify(templates[ix - 1]))

            profile.name = profileName
            profile.description = profileDescription
            profile.pool.port = 10000 + iy

            profiles.push(profile)
        }
    }
}

module.exports = {
    profiles: profiles,
    init: init,
    params: params
}
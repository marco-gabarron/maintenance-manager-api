import 'dotenv/config.js'
import express from 'express'
import multer from 'multer'
import uploadConfig from './src/config/multer.js'

import { CreateUserController } from './src/controllers/create-user.js'
import { UpdateMachineController } from './src/controllers/update-machine.js'
import { UpdateHistoryController } from './src/controllers/update-history.js'
import cors from 'cors'
import fs from 'fs'
import xl from 'excel4node'

// const express = require('express')
// const bodyParser = require("body-parser");

import { PostgresHelper } from './src/db/postgres/helper.js'
import { CreateHistoryController } from './src/controllers/create-history.js'
import { LoginUserController } from './src/controllers/login-user.js'
import { getUserByEmail } from './src/adapters/getUserByEmail.js'
import { PasswordComparatorAdapter } from './src/adapters/password-comparator.js'
import { TokensGeneratorAdapter } from './src/adapters/tokens-generator.js'
import { LoginUserUseCase } from './src/use-cases/login-user.js'
import { auth } from './src/middlewares/auth.js'
import { RefreshTokenController } from './src/controllers/refresh-token.js'
import { RefreshTokenUseCase } from './src/use-cases/refresh-token.js'
import { TokenVerifierAdapter } from './src/adapters/token-verifier.js'
import { GetUserByIdController } from './src/controllers/get-user-by-id.js'
import { CreateChecklistController } from './src/controllers/create-checklist.js'
import { UpdateChecklistController } from './src/controllers/update-checklist.js'
import { CreateChecklistSetController } from './src/controllers/create-checklistset.js'
import { CreateChecklistSetQuestionsController } from './src/controllers/create-checklistset-questions.js'
import { CreateQuestionController } from './src/controllers/create-question.js'
// import { PasswordHasherAdapter } from './src/adapters/password-hasher.js'

const app = express()
app.use(cors())
app.use(auth) // Apply auth middleware globally

const upload = multer(uploadConfig)

// const storage = multer.diskStorage({
//     destination: function (req, file, cb) {
//         if (req.originalUrl.includes('/api/create/machine')) {
//             cb(null, './media-folder/upload/service-agreement') // Ensure this directory exists
//         } else if (req.originalUrl.includes('/api/create/history')) {
//             cb(null, './media-folder/upload/service-report') // Ensure this directory exists
//         }
//     },
//     filename: function (req, file, cb) {
//         const uniquePrefix = Date.now() + '-' + Math.round(Math.random() * 1e9)
//         cb(null, uniquePrefix + '-' + file.originalname)
//     },
// })

// const upload = multer({
//     storage,
//     fileFilter: (req, file, cb) => {
//         if (!file) {
//             return cb(null, false) // Don't save if no file
//         }
//         cb(null, true)
//     },
// })

app.use(express.json())

const querySummary =
    'SELECT A.title AS area, B.machine_type, B.model, B.manufacturer, B.year, B.hours, B.mileage, B.serial_number FROM area AS A INNER JOIN machine AS B ON A.id = B.area_id ORDER BY A.title, B.machine_type, B.model;'

const queryArchived =
    "SELECT A.title AS area, B.service_frequency, B.id, B.plant, B.machine_type, B.model, B.manufacturer, B.year, B.hours, B.mileage, B.serial_number FROM area AS A INNER JOIN machine AS B ON A.id = B.area_id WHERE B.status <> 'active' ORDER BY A.title, B.machine_type, B.model;"

const queryBrakeTest =
    "SELECT A.title AS area, B.machine_type, B.model, B.manufacturer, B.year, B.hours, B.mileage, B.serial_number FROM area AS A INNER JOIN machine AS B ON A.id = B.area_id WHERE B.brake_test = true  AND B.status = 'active' ORDER BY A.title, B.machine_type, B.model;"

const createWorkbook = (headerText) => {
    const workbook = new xl.Workbook()

    // Add Worksheets to the workbook
    const machineSheet = workbook.addWorksheet('Machines')
    // const historySheet = workbook.addWorksheet('Histories')

    // Create a reusable style
    const defaultStyle = workbook.createStyle({
        font: { color: '#000000', size: 12 },
        numberFormat: '#,###; (#,###); -',
        border: {
            left: { style: 'thin', color: '#000000' },
            right: { style: 'thin', color: '#000000' },
            top: { style: 'thin', color: '#000000' },
            bottom: { style: 'thin', color: '#000000' },
        },
    })

    const defaultYearStyle = workbook.createStyle({
        font: { color: '#000000', size: 12 },
        border: {
            left: { style: 'thin', color: '#000000' },
            right: { style: 'thin', color: '#000000' },
            top: { style: 'thin', color: '#000000' },
            bottom: { style: 'thin', color: '#000000' },
        },
    })

    // Create a reusable style
    const defaultHeadersStyle = workbook.createStyle({
        font: { color: '#000000', size: 16, bold: true },
        alignment: { horizontal: 'center' },
        fill: {
            type: 'pattern',
            patternType: 'solid',
            fgColor: 'orange',
        },
        border: {
            left: { style: 'thin', color: '#000000' },
            right: { style: 'thin', color: '#000000' },
            top: { style: 'thin', color: '#000000' },
            bottom: { style: 'thin', color: '#000000' },
        },
    })

    machineSheet
        .cell(1, 1, 1, 8, true)
        .string(headerText)
        .style(defaultHeadersStyle)

    // Set Headers for machineSheet
    machineSheet.cell(2, 1).string('Area').style(defaultHeadersStyle)
    machineSheet.cell(2, 2).string('Machine Type').style(defaultHeadersStyle)
    machineSheet.cell(2, 3).string('Model').style(defaultHeadersStyle)
    machineSheet.cell(2, 4).string('Manufacturer').style(defaultHeadersStyle)
    machineSheet.cell(2, 5).string('Year').style(defaultHeadersStyle)
    machineSheet.cell(2, 6).string('Hours').style(defaultHeadersStyle)
    machineSheet.cell(2, 7).string('Mileage').style(defaultHeadersStyle)
    machineSheet.cell(2, 8).string('Serial Number').style(defaultHeadersStyle)

    machineSheet.column(1).setWidth(15)
    machineSheet.column(2).setWidth(25)
    machineSheet.column(3).setWidth(25)
    machineSheet.column(4).setWidth(30)
    machineSheet.column(5).setWidth(10)
    machineSheet.column(6).setWidth(10)
    machineSheet.column(7).setWidth(10)
    machineSheet.column(8).setWidth(35)

    machineSheet.row(1).setHeight(20)
    machineSheet.row(2).setHeight(20)

    // Set Headers for historySheet
    // historySheet.cell(1, 1).string('ID').style(defaultStyle)
    // historySheet.cell(1, 2).string('Machine ID').style(defaultStyle)
    // historySheet.cell(1, 3).string('Description').style(defaultStyle)
    // historySheet.cell(1, 4).string('Date').style(defaultStyle)

    return { workbook, machineSheet, defaultStyle, defaultYearStyle }
}

//Allow client to download spreadsheet
app.get('/maintenance/download/spreadsheet', async (request, response) => {
    let headerText = ''
    let query = ''
    const filter = request.query.filter

    if (filter === 'summary') {
        headerText = 'Summary Machines Report'
        query = querySummary
    } else if (filter === 'braketest') {
        headerText = 'Brake Test Machines Report'
        query = queryBrakeTest
    } else if (filter === 'archived') {
        headerText = 'Archived Machines Report'
        query = queryArchived
    } else {
        headerText = 'Maintenance Report'
    }

    const { workbook, machineSheet, defaultStyle, defaultYearStyle } =
        createWorkbook(headerText)

    const machines = await PostgresHelper.query(query)
    // const histories = await PostgresHelper.query(
    //     'SELECT * FROM history ORDER BY machine_id, date;',
    // )

    const cellString = (sheet, r, c, val) =>
        sheet
            .cell(r, c)
            .string(val == null ? '' : String(val))
            .style(defaultStyle)
    const cellNumber = (sheet, r, c, val) =>
        val == null || Number.isNaN(Number(val))
            ? sheet.cell(r, c).string('').style(defaultStyle)
            : sheet.cell(r, c).number(Number(val)).style(defaultStyle)
    const cellYear = (sheet, r, c, val) =>
        val == null || Number.isNaN(Number(val))
            ? sheet.cell(r, c).string('').style(defaultYearStyle)
            : sheet.cell(r, c).number(Number(val)).style(defaultYearStyle)
    // const cellBool = (sheet, r, c, val) =>
    //     val == null
    //         ? sheet.cell(r, c).string('').style(defaultStyle)
    //         : sheet.cell(r, c).bool(Boolean(val)).style(defaultStyle)
    // const cellDate = (sheet, r, c, val) =>
    //     val == null
    //         ? sheet.cell(r, c).string('').style(defaultStyle)
    //         : sheet.cell(r, c).date(new Date(val)).style(defaultStyle)

    machines.forEach((machine, index) => {
        const row = index + 3
        cellString(machineSheet, row, 1, machine.area)
        cellString(machineSheet, row, 2, machine.machine_type)
        cellString(machineSheet, row, 3, machine.model)
        cellString(machineSheet, row, 4, machine.manufacturer)
        cellYear(machineSheet, row, 5, machine.year)
        cellNumber(machineSheet, row, 6, machine.hours)
        cellNumber(machineSheet, row, 7, machine.mileage)
        cellString(machineSheet, row, 8, machine.serial_number)
    })

    // histories.forEach((history, index) => {
    //     const row = index + 2
    //     cellNumber(historySheet, row, 1, history.id)
    //     cellNumber(historySheet, row, 2, history.machine_id)
    //     cellString(historySheet, row, 3, history.description)
    //     cellDate(historySheet, row, 4, history.date)
    // })

    workbook
        .writeToBuffer()
        .then((buffer) => {
            response.setHeader(
                'Content-Disposition',
                'attachment; filename="maintenance_data.xlsx"',
            )
            response.setHeader(
                'Content-Type',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            )
            response.send(buffer)
        })
        .catch((err) => {
            console.error('Excel generation error', err)
            response.status(500).send('Error generating spreadsheet')
        })
})

app.post(
    '/api/create/machine',
    upload.single('file'), // multer saves the file first
    async (request, response) => {
        // attach filename to the body so controller can see it
        if (request.file) {
            request.body.params = request.body.params || {}
            request.body.params.file_service_agreement = request.file.filename
        } else {
            request.body.params = request.body.params || {}
            request.body.params.file_service_agreement = null
        }

        const createUserController = new CreateUserController()
        const { statusCode, body } = await createUserController.execute(request)
        response.status(statusCode).send(body)
    },
)

//History create endpoint
app.post('/api/create/history', upload.any(), async (request, response) => {
    const createHistoryController = new CreateHistoryController()
    const { statusCode, body: responseBody } =
        await createHistoryController.execute(request)
    response.status(statusCode).send(responseBody)
})

//Checklist create endpoint
app.post('/api/create/checklist', upload.any(), async (request, response) => {
    const createChecklistController = new CreateChecklistController()
    const { statusCode, body: responseBody } =
        await createChecklistController.execute(request)
    response.status(statusCode).send(responseBody)
})

app.post('/api/create/checklist-set', async (request, response) => {
    const createChecklistSetController = new CreateChecklistSetController()
    const { statusCode, body: responseBody } =
        await createChecklistSetController.execute(request)
    responseBody.nquestions = responseBody.nquestions || 0
    response.status(statusCode).send(responseBody)
})

app.post('/api/create/checklist-set-questions', async (request, response) => {
    // const { checklist_set_id, question_ids } = request.body.params
    const createChecklistSetQuestionsController =
        new CreateChecklistSetQuestionsController()
    const { statusCode, body: responseBody } =
        await createChecklistSetQuestionsController.execute(request)
    response.status(statusCode).send(responseBody)
})

app.post('/api/create/question', async (request, response) => {
    const createQuestionController = new CreateQuestionController()
    const { statusCode, body: responseBody } =
        await createQuestionController.execute(request)
    response.status(statusCode).send(responseBody)
})

//Copy for PDF file version
// app.post(
//     '/api/create/history',
//     upload.single('file'),
//     async (request, response) => {
//         // attach filename to the body so controller can see it
//         if (request.file) {
//             request.body.params = request.body.params || {}
//             request.body.params.file_service_report = request.file.filename
//         } else {
//             request.body.params = request.body.params || {}
//             request.body.params.file_service_report = null
//         }

//         const createHistoryController = new CreateHistoryController()
//         const { statusCode, body } =
//             await createHistoryController.execute(request)
//         response.status(statusCode).send(body)
//     },
// )

// app.get('/create-user', async () => {
//     const passwordHasherAdapter = new PasswordHasherAdapter()
//     const hashedPassword = await passwordHasherAdapter.execute('Yard1234!')
//     await PostgresHelper.query(
//         'INSERT INTO users(ID, name, email, password) VALUES($1, $2, $3, $4) RETURNING *',
//         [
//             'a74da0d7-6152-4e47-bc6f-6df1c7cee267',
//             'Yard Operator',
//             'yard@hanlonconcrete.ie',
//             hashedPassword,
//         ],
//     )
// })

//Machine update endpoint
app.patch('/api/update/machine/:machineId', async (request, response) => {
    const updateMachineController = new UpdateMachineController()
    const { statusCode, body } = await updateMachineController.execute(request)
    response.status(statusCode).send(body)
})

//History update endpoint
app.patch('/api/update/history/:historyId', async (request, response) => {
    const updateHistoryController = new UpdateHistoryController()
    const { statusCode, body } = await updateHistoryController.execute(request)
    response.status(statusCode).send(body)
})

//Checklist update endpoint to add open/closed and corrective action fields
app.patch('/api/update/checklist/:checklistId', async (request, response) => {
    const updateChecklistController = new UpdateChecklistController()
    const { statusCode, body } =
        await updateChecklistController.execute(request)
    response.status(statusCode).send(body)
})

//Get all areas
app.get('/maintenance/areas', async (request, response) => {
    const results = await PostgresHelper.query(
        'SELECT * FROM area ORDER BY title;',
    )
    response.send(JSON.stringify(results))
    // response.json({ info: 'Node.js, Express, and Postgres API' })
})

//Get questions for a checklist set - Used in the app to populate the checklist form with the correct questions for the selected checklist set
app.get(
    '/maintenance/checklist/questions/:checklistSetId',
    async (request, response) => {
        const checklistSetId = parseInt(request.params.checklistSetId)
        const results = await PostgresHelper.query(
            '  SELECT A.text, A.id FROM questions_checklist as A INNER JOIN checklistset_questions as B ON A.id = B.question_id WHERE B.checklist_set_id = $1 ORDER BY A.id ASC;',
            [checklistSetId],
        )
        response.send(JSON.stringify(results))
        // response.json({ info: 'Node.js, Express, and Postgres API' })
    },
)

//FILTERED ROUTES
//get all the machines for summary
app.get('/maintenance/machines/summary', async (request, response) => {
    const results = await PostgresHelper.query(querySummary)
    response.send(JSON.stringify(results))
    // response.json({ info: 'Node.js, Express, and Postgres API' })
})

//get all the machines for archived
app.get('/maintenance/machines/archived', async (request, response) => {
    const results = await PostgresHelper.query(queryArchived)
    response.send(JSON.stringify(results))
    // response.json({ info: 'Node.js, Express, and Postgres API' })
})

//get all the machines for archived
app.get('/maintenance/machines/archivedList', async (request, response) => {
    const results = await PostgresHelper.query(queryArchived)
    response.send(JSON.stringify(results))
    // response.json({ info: 'Node.js, Express, and Postgres API' })
})

//get all the machines for Brake Test
app.get('/maintenance/machines/braketest', async (request, response) => {
    const results = await PostgresHelper.query(queryBrakeTest)
    response.send(JSON.stringify(results))
    // response.json({ info: 'Node.js, Express, and Postgres API' })
})

//END OF FILTERED ROUTES

//get area by ID
app.get('/maintenance/areas/:ID', async (request, response) => {
    const id = parseInt(request.params.ID)
    const results = await PostgresHelper.query(
        'SELECT * FROM area WHERE id = $1 ORDER BY title',
        [id],
    )
    response.send(JSON.stringify(results[0]))
    // response.json({ info: 'Node.js, Express, and Postgres API' })
})

//Get machines by area ID
app.get('/maintenance/machines/:areaId', async (request, response) => {
    const areaId = parseInt(request.params.areaId)
    const results = await PostgresHelper.query(
        'SELECT * FROM machine WHERE area_id = $1 AND status = $2 ORDER BY machine_type, model',
        [areaId, 'active'],
    )
    response.send(JSON.stringify(results))
})

//Get machine by ID
app.get('/maintenance/machine/:id', async (request, response) => {
    //SELECT * FROM machine AS A INNER JOIN area AS B ON A.area_id = B.id WHERE id = $1;
    const results = await PostgresHelper.query(
        'SELECT * FROM machine WHERE id = $1',
        [request.params.id],
        //SELECT * FROM machine WHERE id = '91d9de53-0063-4fcd-939a-cd4d7cb552dc';
    )
    response.send(JSON.stringify(results[0]))
})

//Check if checklist exists for a machine on a given date, and return the checklist and its associated questions if it does
app.get('/maintenance/checklist', async (request, response) => {
    const { machine_id, date } = request.query
    //SELECT * FROM machine AS A INNER JOIN area AS B ON A.area_id = B.id WHERE id = $1;
    // SELECT A.title AS area, B.service_frequency, B.id, B.plant, B.machine_type, B.model, B.manufacturer, B.year, B.hours, B.mileage, B.serial_number FROM area AS A INNER JOIN machine AS B ON A.id = B.area_id WHERE B.status <> 'active' ORDER BY A.title, B.machine_type, B.model;
    const results = await PostgresHelper.query(
        'SELECT A.*, json_agg(B) AS questionnaire FROM checklist as A INNER JOIN questionnaire_checklist as B on A.id = B.checklist_id WHERE A.machine_id = $1 AND A.date = $2 GROUP BY A.id;',
        [machine_id, date],
    )
    response.send(JSON.stringify(results[0]))
})

//Get all checklists with their associated machine information
app.get('/maintenance/checklists', async (request, response) => {
    //SELECT * FROM machine AS A INNER JOIN area AS B ON A.area_id = B.id WHERE id = $1;
    // SELECT A.title AS area, B.service_frequency, B.id, B.plant, B.machine_type, B.model, B.manufacturer, B.year, B.hours, B.mileage, B.serial_number FROM area AS A INNER JOIN machine AS B ON A.id = B.area_id WHERE B.status <> 'active' ORDER BY A.title, B.machine_type, B.model;
    const results = await PostgresHelper.query(
        'SELECT A.*, B.model as model, B.machine_type FROM checklist as A INNER JOIN machine as B on A.machine_id = B.id ORDER BY date;',
    )
    response.send(JSON.stringify(results))
})

//Get checklist detail by checklist ID, including its associated questions
app.get(
    '/maintenance/checklist-detail/:checklistId',
    async (request, response) => {
        //SELECT * FROM machine AS A INNER JOIN area AS B ON A.area_id = B.id WHERE id = $1;
        // SELECT A.title AS area, B.service_frequency, B.id, B.plant, B.machine_type, B.model, B.manufacturer, B.year, B.hours, B.mileage, B.serial_number FROM area AS A INNER JOIN machine AS B ON A.id = B.area_id WHERE B.status <> 'active' ORDER BY A.title, B.machine_type, B.model;
        const results = await PostgresHelper.query(
            'SELECT A.*, json_agg(B) AS questionnaire FROM checklist as A INNER JOIN questionnaire_checklist as B on A.id = B.checklist_id WHERE A.id = $1 GROUP BY A.id;',
            [request.params.checklistId],
        )
        response.send(JSON.stringify(results[0]))
    },
)
app.get(
    '/maintenance/checklist-set-details/:checklistSetId',
    async (request, response) => {
        //SELECT * FROM machine AS A INNER JOIN area AS B ON A.area_id = B.id WHERE id = $1;
        // SELECT A.title AS area, B.service_frequency, B.id, B.plant, B.machine_type, B.model, B.manufacturer, B.year, B.hours, B.mileage, B.serial_number FROM area AS A INNER JOIN machine AS B ON A.id = B.area_id WHERE B.status <> 'active' ORDER BY A.title, B.machine_type, B.model;
        const results = await PostgresHelper.query(
            'SELECT Q.*, EXISTS (SELECT 1 FROM checklistset_questions AS CSQ WHERE CSQ.checklist_set_id = $1 AND CSQ.question_id = Q.id) AS selected FROM questions_checklist AS Q ORDER BY Q.id',
            [request.params.checklistSetId],
        )

        response.send(JSON.stringify(results))
    },
)

app.get('/maintenance/defects', async (request, response) => {
    //SELECT * FROM machine AS A INNER JOIN area AS B ON A.area_id = B.id WHERE id = $1;
    // SELECT A.title AS area, B.service_frequency, B.id, B.plant, B.machine_type, B.model, B.manufacturer, B.year, B.hours, B.mileage, B.serial_number FROM area AS A INNER JOIN machine AS B ON A.id = B.area_id WHERE B.status <> 'active' ORDER BY A.title, B.machine_type, B.model;
    const results = await PostgresHelper.query(
        'SELECT A.*, B.model as model, B.machine_type FROM checklist as A INNER JOIN machine as B on A.machine_id = B.id WHERE defective = true ORDER BY date;',
    )
    response.send(JSON.stringify(results))
})

app.get('/maintenance/checklist-sets', async (request, response) => {
    //SELECT * FROM machine AS A INNER JOIN area AS B ON A.area_id = B.id WHERE id = $1;
    // SELECT A.title AS area, B.service_frequency, B.id, B.plant, B.machine_type, B.model, B.manufacturer, B.year, B.hours, B.mileage, B.serial_number FROM area AS A INNER JOIN machine AS B ON A.id = B.area_id WHERE B.status <> 'active' ORDER BY A.title, B.machine_type, B.model;
    const results = await PostgresHelper.query(
        'SELECT A.*, COALESCE(Q.nquestions, 0) AS nquestions FROM checklist_set AS A LEFT JOIN (SELECT checklist_set_id, COUNT(*) AS nquestions FROM checklistset_questions GROUP BY checklist_set_id) AS Q ON A.id = Q.checklist_set_id ORDER BY A.id;',
    )
    response.send(JSON.stringify(results))
})

//Get history by ID
app.get('/maintenance/history/:id', async (request, response) => {
    const history = await PostgresHelper.query(
        // 'SELECT history.*, service_report.* FROM history INNER JOIN service_report ON history.id = service_report.history_id WHERE history.id = $1 ORDER BY history.date DESC',
        'SELECT * FROM history WHERE id = $1',
        [request.params.id],
    )
    const files = await PostgresHelper.query(
        'SELECT * FROM service_report WHERE history_id = $1',
        [request.params.id],
    )
    history[0].files = files
    response.send(JSON.stringify(history[0]))
})

//Get histories by machine ID
app.get(
    '/maintenance/machine/histories/:machineId',
    async (request, response) => {
        const results = await PostgresHelper.query(
            //'SELECT history.*, service_report.* FROM history INNER JOIN service_report ON history.id = service_report.history_id WHERE history.machine_id = $1 ORDER BY history.date DESC',
            'SELECT * FROM history WHERE machine_id = $1 ORDER BY date DESC',
            [request.params.machineId],
        )
        response.send(JSON.stringify(results))
    },
)

app.post('/login', async (request, response) => {
    const getUserByEmailAdapter = new getUserByEmail()
    const passwordComparatorAdapter = new PasswordComparatorAdapter()
    const tokensGeneratorAdapter = new TokensGeneratorAdapter()

    const loginUserUseCase = new LoginUserUseCase(
        getUserByEmailAdapter,
        passwordComparatorAdapter,
        tokensGeneratorAdapter,
    )
    const loginUserController = new LoginUserController(loginUserUseCase)
    const { statusCode, body } = await loginUserController.execute(request)
    response.status(statusCode).send(body)
})

app.post('/refresh-token', async (request, response) => {
    const tokensGeneratorAdapter = new TokensGeneratorAdapter()
    const tokenVerifierAdapter = new TokenVerifierAdapter()
    const refreshTokenUseCase = new RefreshTokenUseCase(
        tokensGeneratorAdapter,
        tokenVerifierAdapter,
    )
    const refreshTokenController = new RefreshTokenController(
        refreshTokenUseCase,
    )
    const { statusCode, body } = await refreshTokenController.execute(request)
    response.status(statusCode).send(body)
})

app.get('/me', async (request, response) => {
    const user = await PostgresHelper.query(
        'SELECT * FROM users WHERE id = $1',
        [request.userId],
    )

    const getUserByIdController = new GetUserByIdController()

    const { statusCode, body } = await getUserByIdController.execute(user[0])

    // const { statusCode, body } = await getUserByIdController.execute({
    //     ...request,
    //     params: {
    //         userId: request.userId,
    //     },
    // })

    response.status(statusCode).send(body)
})

//Get PDF attachment
app.get('/api/downloads/:fileName', (req, res) => {
    // response.send('It gets here')
    let path = ''

    if (req.query.originalSource === 'service-agreement') {
        path = './media-folder/upload/service-agreement/' + req.params.fileName
    } else if (req.query.originalSource === 'service-report') {
        path = './media-folder/upload/service-report/' + req.params.fileName
    }

    const filename = req.params.fileName
    fs.readFile(path, (err, data) => {
        if (err) {
            res.writeHead(500, { 'content-type': 'text/plain' })
            res.end('Error reading file')
        } else {
            res.writeHead(200, {
                'content-type': 'application/pdf',
                'content-disposition': 'inline ; filename=' + filename,
            })
            res.end(data)
        }
    })
})

app.listen(process.env.PORT, () => {
    console.log(`App running on port ${process.env.PORT}.`)
})

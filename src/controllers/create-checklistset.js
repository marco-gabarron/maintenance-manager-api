import { CreateChecklistSetUseCase } from '../use-cases/create-checklistset.js'

export class CreateChecklistSetController {
    async execute(httpRequest) {
        try {
            const params = httpRequest.body

            // Call use case to create user when inputs are valid
            const createdChecklistUseCase = new CreateChecklistSetUseCase()

            const createdChecklist =
                await createdChecklistUseCase.execute(params)

            return {
                statusCode: 200,
                body: createdChecklist,
            }

            //Return response to user(status code)
        } catch (error) {
            console.error('Error in CreateChecklistSetController:', error)
            return {
                statusCode: 500,
                body: 'Internal server error',
            }
        }
    }
}

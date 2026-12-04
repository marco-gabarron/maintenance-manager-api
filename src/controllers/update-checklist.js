import { UpdateChecklistUseCase } from '../use-cases/update-checklist.js'

export class UpdateChecklistController {
    async execute(httpRequest) {
        try {
            const params = httpRequest.body
            const checklistId = httpRequest.params.checklistId

            //Call use case to create user when inputs are valid
            const updatedChecklistUseCase = new UpdateChecklistUseCase()

            const updatedChecklist = await updatedChecklistUseCase.execute(
                checklistId,
                params,
            )

            return {
                statusCode: 200,
                body: updatedChecklist,
            }

            //Return response to user(status code)
        } catch (error) {
            console.error('Error in UpdateChecklistController:', error)
            return {
                statusCode: 500,
                body: 'Internal server error',
            }
        }
    }
}

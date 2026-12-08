import { CreateQuestionUseCase } from '../use-cases/create-question.js'

export class CreateQuestionController {
    async execute(httpRequest) {
        try {
            const params = httpRequest.body

            // Call use case to create user when inputs are valid
            const createdQuestionUseCase = new CreateQuestionUseCase()

            const createdQuestion = await createdQuestionUseCase.execute(params)

            return {
                statusCode: 200,
                body: createdQuestion,
            }

            //Return response to user(status code)
        } catch (error) {
            console.error('Error in CreateQuestionController:', error)
            return {
                statusCode: 500,
                body: 'Internal server error',
            }
        }
    }
}

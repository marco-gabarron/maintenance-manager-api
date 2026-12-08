import { PostgresCreateQuestionRepository } from '../repositories/postgres/create-question.js'

export class CreateQuestionUseCase {
    async execute(createQuestionParams) {
        //TODO: verify if inputs are valid - requires get user repository to be ready

        //store user in database
        const checklistQuestion = {
            ...createQuestionParams,
        }

        // Use repository to create user
        const postgresCreateChecklistSetRepository =
            new PostgresCreateQuestionRepository()
        const createdQuestion =
            await postgresCreateChecklistSetRepository.execute(
                checklistQuestion,
            )
        return createdQuestion
    }
}

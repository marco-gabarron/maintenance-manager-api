import { PostgresCreateChecklistSetRepository } from '../repositories/postgres/create-checklistset.js'

export class CreateChecklistSetUseCase {
    async execute(createChecklistSetParams) {
        //TODO: verify if inputs are valid - requires get user repository to be ready

        //store user in database
        const checklistSet = {
            ...createChecklistSetParams,
        }

        // Use repository to create user
        const postgresCreateChecklistSetRepository =
            new PostgresCreateChecklistSetRepository()
        const createdChecklistSet =
            await postgresCreateChecklistSetRepository.execute(checklistSet)
        return createdChecklistSet
    }
}

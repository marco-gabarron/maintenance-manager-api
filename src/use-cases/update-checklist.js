// import bcrypt from 'bcrypt'
import { PostgresUpdateChecklistRepository } from '../repositories/postgres/update-checklist.js'

export class UpdateChecklistUseCase {
    async execute(checklistId, updateChecklistParams) {
        //TODO: verify if inputs are valid - requires get user repository to be ready

        //criptograph password, useful when auth is implemented
        // const hashedPassword = await bcrypt.hash(createUserParams.password, 10)

        //store user in database
        const checklist = {
            ...updateChecklistParams,
            // password: hashedPassword,
        }

        // Use repository to create user
        const postgresUpdateChecklistRepository =
            new PostgresUpdateChecklistRepository()
        const updatedChecklist =
            await postgresUpdateChecklistRepository.execute(
                checklistId,
                checklist,
            )
        return updatedChecklist
    }
}

import { PostgresHelper } from '../../db/postgres/helper.js'

export class PostgresCreateChecklistSetRepository {
    async execute(createChecklistSetParams) {
        // create user in postgres
        return await PostgresHelper.query(
            'INSERT INTO checklist_set(name) VALUES($1) RETURNING *',
            [createChecklistSetParams.name],
        )
    }
}

import { PostgresHelper } from '../../db/postgres/helper.js'

export class PostgresCreateQuestionRepository {
    async execute(createQuestionParams) {
        // create user in postgres
        return await PostgresHelper.query(
            'INSERT INTO questions_checklist (text) VALUES ($1) RETURNING *',
            [createQuestionParams.text],
        )
    }
}

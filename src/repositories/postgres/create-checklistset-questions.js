import { PostgresHelper } from '../../db/postgres/helper.js'

export class PostgresCreateChecklistSetQuestionsRepository {
    async execute(createChecklistSetParams) {
        await PostgresHelper.query(
            'DELETE FROM checklistset_questions WHERE checklist_set_id = $1;',
            [createChecklistSetParams.checklist_set_id],
        )

        // create user in postgres
        return await PostgresHelper.query(
            `INSERT INTO checklistset_questions (checklist_set_id, question_id) VALUES ${createChecklistSetParams.questions};`,
        )
    }
}

import { PostgresCreateChecklistSetQuestionsRepository } from '../repositories/postgres/create-checklistset-questions.js'

export class CreateChecklistSetQuestionsUseCase {
    async execute(createChecklistSetParams) {
        //TODO: verify if inputs are valid - requires get user repository to be ready

        //store user in database
        const checklistSetQuestions =
            createChecklistSetParams.checklist_set_questions
                .filter((question) => question.selected === true)
                .map((question) => ({
                    checklist_set_id: createChecklistSetParams.checklist_set_id,
                    question_id: question.id,
                }))
        const tuples = checklistSetQuestions
            .map(
                ({ checklist_set_id, question_id }) =>
                    `(${checklist_set_id}, ${question_id})`,
            )
            .join(',\n')

        const questions = {
            ...createChecklistSetParams,
            questions: tuples,
        }

        // Use repository to create user
        const postgresCreateChecklistSetQuestionsRepository =
            new PostgresCreateChecklistSetQuestionsRepository()
        const createdChecklistSetQuestions =
            await postgresCreateChecklistSetQuestionsRepository.execute(
                questions,
            )
        return createdChecklistSetQuestions
    }
}

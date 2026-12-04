import { PostgresHelper } from '../../db/postgres/helper.js'

export class PostgresUpdateChecklistRepository {
    async execute(checklistId, updateChecklistParams) {
        const updateFields = []
        const updateValues = []

        Object.keys(updateChecklistParams).forEach((key) => {
            updateFields.push(`${key} = $${updateValues.length + 1}`)
            updateValues.push(updateChecklistParams[key])
        })

        updateValues.push(checklistId)

        const updateQuery = `
        UPDATE checklist 
        SET ${updateFields.join(', ')}
        WHERE id = $${updateValues.length} 
        RETURNING *
        `

        const updatedChecklist = await PostgresHelper.query(
            updateQuery,
            updateValues,
        )

        return updatedChecklist[0]
    }
}

BEGIN;

ALTER TABLE "AssignmentTypes" ADD COLUMN institution_id UUID;
ALTER TABLE examinations ADD COLUMN examination_type_id UUID;
ALTER TABLE examination_tasks ADD COLUMN examination_type_id UUID;
CREATE TABLE examination_types (
    id UUID PRIMARY KEY,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL,
    deleted_at TIMESTAMP,
    institution_id UUID,
    name VARCHAR NOT NULL,
    description TEXT
);

-- Keep class ownership stable while collecting references, including archived rows.
LOCK TABLE "Assignments", modules, class_subjects, "Classes" IN SHARE ROW EXCLUSIVE MODE;
CREATE TEMP TABLE type_refs ON COMMIT DROP AS
SELECT 'assignment' AS source, a.id, a.assignment_type_id AS old_id, c.institution_id
FROM "Assignments" a
LEFT JOIN modules m ON m.id = a.module_id
LEFT JOIN class_subjects s ON s.id = m.class_subject_id
LEFT JOIN "Classes" c ON c.id = s.class_id
UNION ALL
SELECT 'exam', e.id, e.assignment_type_id, c.institution_id
FROM examinations e
LEFT JOIN class_subjects s ON s.id = e.class_subject_id
LEFT JOIN "Classes" c ON c.id = s.class_id
UNION ALL
SELECT 'task', t.id, t.assignment_type_id, c.institution_id
FROM examination_tasks t
LEFT JOIN examinations e ON e.id = t.examination_id
LEFT JOIN class_subjects s ON s.id = e.class_subject_id
LEFT JOIN "Classes" c ON c.id = s.class_id;

DO $$
BEGIN
    IF EXISTS (SELECT FROM type_refs WHERE institution_id IS NULL) THEN
        RAISE EXCEPTION 'Missing class institution. Repair module or examination class links before migration.';
    END IF;
    IF EXISTS (SELECT FROM "AssignmentTypes" a WHERE NOT EXISTS
               (SELECT FROM type_refs r WHERE r.old_id = a.id)) THEN
        RAISE EXCEPTION 'Unused assignment type. Confirm ownership and supply an explicit mapping before migration.';
    END IF;
END $$;

-- Prefer keeping the original UUID on an institution with regular assignments.
CREATE TEMP TABLE type_map ON COMMIT DROP AS
SELECT old_id, institution_id,
       CASE WHEN row_number() OVER (
           PARTITION BY old_id ORDER BY bool_or(source = 'assignment') DESC, institution_id
       ) = 1 THEN old_id ELSE gen_random_uuid() END AS assignment_id,
       CASE WHEN bool_or(source <> 'assignment') THEN gen_random_uuid() END AS exam_id
FROM type_refs
WHERE old_id IS NOT NULL
GROUP BY old_id, institution_id;
ALTER TABLE type_map ADD PRIMARY KEY (old_id, institution_id);

UPDATE "AssignmentTypes" a SET institution_id = m.institution_id
FROM type_map m WHERE a.id = m.assignment_id;

INSERT INTO examination_types (id, institution_id, name, description, created_at, updated_at, deleted_at)
SELECT m.exam_id, m.institution_id, a.name, a.description, a.created_at, a.updated_at, a.deleted_at
FROM type_map m JOIN "AssignmentTypes" a ON a.id = m.old_id
WHERE m.exam_id IS NOT NULL;

UPDATE examinations e SET examination_type_id = m.exam_id
FROM type_refs r JOIN type_map m USING (old_id, institution_id)
WHERE r.source = 'exam' AND e.id = r.id;

-- A task's own nullable type is independent of its parent.
UPDATE examination_tasks t SET examination_type_id = m.exam_id
FROM type_refs r JOIN type_map m USING (old_id, institution_id)
WHERE r.source = 'task' AND t.id = r.id;

-- Replace global uniqueness before inserting copies with the same name.
CREATE UNIQUE INDEX "AssignmentTypes_institution_id_name_key" ON "AssignmentTypes"(institution_id, name);
DROP INDEX "AssignmentTypes_name_key";
INSERT INTO "AssignmentTypes" (id, institution_id, name, description, created_at, updated_at, deleted_at)
SELECT m.assignment_id, m.institution_id, a.name, a.description, a.created_at, a.updated_at, a.deleted_at
FROM type_map m JOIN "AssignmentTypes" a ON a.id = m.old_id
WHERE m.assignment_id <> m.old_id;

UPDATE "Assignments" a SET assignment_type_id = m.assignment_id
FROM type_refs r JOIN type_map m USING (old_id, institution_id)
WHERE r.source = 'assignment' AND a.id = r.id AND m.assignment_id <> m.old_id;

DO $$
BEGIN
    IF EXISTS (
        SELECT FROM type_refs r
        LEFT JOIN type_map m USING (old_id, institution_id)
        LEFT JOIN "Assignments" a ON r.source = 'assignment' AND a.id = r.id
        LEFT JOIN examinations e ON r.source = 'exam' AND e.id = r.id
        LEFT JOIN examination_tasks t ON r.source = 'task' AND t.id = r.id
        WHERE (r.old_id IS NOT NULL AND m.old_id IS NULL)
           OR (r.source = 'assignment' AND a.assignment_type_id IS DISTINCT FROM m.assignment_id)
           OR (r.source = 'exam' AND e.examination_type_id IS DISTINCT FROM m.exam_id)
           OR (r.source = 'task' AND t.examination_type_id IS DISTINCT FROM m.exam_id)
    ) THEN
        RAISE EXCEPTION 'Type mapping failed. No old columns have been dropped.';
    END IF;
END $$;

ALTER TABLE "AssignmentTypes" ALTER COLUMN institution_id SET NOT NULL,
    ADD CONSTRAINT "AssignmentTypes_institution_id_fkey" FOREIGN KEY (institution_id)
    REFERENCES institutions(id) ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "AssignmentTypes_institution_id_idx" ON "AssignmentTypes"(institution_id);

ALTER TABLE examination_types ALTER COLUMN institution_id SET NOT NULL,
    ADD CONSTRAINT examination_types_institution_id_fkey FOREIGN KEY (institution_id)
    REFERENCES institutions(id) ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE UNIQUE INDEX examination_types_institution_id_name_key ON examination_types(institution_id, name);
CREATE INDEX examination_types_institution_id_idx ON examination_types(institution_id);
CREATE INDEX examination_types_name_idx ON examination_types(name);

ALTER TABLE examinations ADD CONSTRAINT examinations_examination_type_id_fkey
    FOREIGN KEY (examination_type_id) REFERENCES examination_types(id) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE examination_tasks ADD CONSTRAINT examination_tasks_examination_type_id_fkey
    FOREIGN KEY (examination_type_id) REFERENCES examination_types(id) ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX examinations_examination_type_id_idx ON examinations(examination_type_id);
CREATE INDEX examination_tasks_examination_type_id_idx ON examination_tasks(examination_type_id);

ALTER TABLE examinations DROP CONSTRAINT examinations_assignment_type_id_fkey, DROP COLUMN assignment_type_id;
ALTER TABLE examination_tasks DROP CONSTRAINT examination_tasks_assignment_type_id_fkey, DROP COLUMN assignment_type_id;
COMMIT;

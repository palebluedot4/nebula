-- name: Add :one
INSERT INTO notes (body)
VALUES (@body)
RETURNING id;

-- name: Latest :many
SELECT id, body
FROM notes
ORDER BY created_at DESC, id DESC
LIMIT @max_rows;

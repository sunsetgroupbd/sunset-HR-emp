#!/bin/bash
# ==============================================================================
# SunsetHR Database Restore Script
# Restores a gzipped pg_dump file into the hr_db_postgres container.
# ==============================================================================
set -e

if [ -z "$1" ]; then
    echo "Usage: $0 <path_to_backup_file.sql.gz>"
    echo "Example: $0 /var/backups/sunsethr/hr_db_backup_20261126_020000.sql.gz"
    exit 1
fi

BACKUP_FILE="$1"
CONTAINER_NAME="sunsethr_db"
DB_USER="sunsethr_user"
DB_NAME="sunsethr_db"

if [ ! -f "${BACKUP_FILE}" ]; then
    echo "Error: Backup file ${BACKUP_FILE} not found."
    exit 1
fi

echo "WARNING: This will overwrite data in ${DB_NAME} inside ${CONTAINER_NAME}."
read -p "Are you sure you want to proceed? (y/N): " CONFIRM
if [[ "${CONFIRM}" != "y" && "${CONFIRM}" != "Y" ]]; then
    echo "Restore cancelled."
    exit 0
fi

echo "Restoring ${BACKUP_FILE} to ${DB_NAME}..."
gunzip -c "${BACKUP_FILE}" | docker exec -i "${CONTAINER_NAME}" psql -U "${DB_USER}" -d "${DB_NAME}"

echo "Database restored successfully."

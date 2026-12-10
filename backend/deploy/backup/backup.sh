#!/bin/bash
# ==============================================================================
# SunsetHR Database Backup Script
# Runs nightly via cron on host. Gzips dump and retains backups for 14 days.
# ==============================================================================
set -e

BACKUP_DIR="/var/backups/sunsethr"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/hr_db_backup_${TIMESTAMP}.sql.gz"
CONTAINER_NAME="sunsethr_db"
DB_USER="sunsethr_user"
DB_NAME="sunsethr_db"

mkdir -p "${BACKUP_DIR}"

echo "[$(date)] Starting backup of ${DB_NAME} from ${CONTAINER_NAME}..."

# Execute pg_dump inside container and pipe to gzip on host
docker exec -t "${CONTAINER_NAME}" pg_dump -U "${DB_USER}" -d "${DB_NAME}" --clean --if-exists | gzip > "${BACKUP_FILE}"

echo "[$(date)] Backup successfully saved to ${BACKUP_FILE}"

# Enforce 14-day retention policy (delete backups older than 14 days)
find "${BACKUP_DIR}" -name "hr_db_backup_*.sql.gz" -type f -mtime +14 -exec rm -f {} +
echo "[$(date)] Older backups purged (retention: 14 days)."

# Off-server copy instructions:
# To copy off-server to an S3-compatible bucket or remote backup server:
# rclone copy "${BACKUP_FILE}" remote:my-backup-bucket/sunsethr/

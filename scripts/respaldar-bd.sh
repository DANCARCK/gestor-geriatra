#!/usr/bin/env sh
# Respaldo de la base de datos del gestor (MySQL del contenedor `db`) en un archivo comprimido con fecha.
# Uso (desde cualquier carpeta):  sh scripts/respaldar-bd.sh [carpeta-destino]      (por defecto ./respaldos)
#
# La contrasena no se escribe en la linea de comandos: mysqldump la lee (MYSQL_PWD) de la variable que ya tiene el contenedor.
# Guarda el respaldo FUERA del servidor (otro equipo o almacenamiento externo): un respaldo en el mismo disco no
# protege contra perder el disco.
#
# Restaurar en una BD vacia:
#   gunzip -c respaldos/gestor-AAAAMMDD-HHMMSS.sql.gz | docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot -h127.0.0.1 -P3307'
set -eu

cd "$(dirname "$0")/.."
DESTINO="${1:-respaldos}"
mkdir -p "$DESTINO"
ARCHIVO="$DESTINO/gestor-$(date +%Y%m%d-%H%M%S).sql.gz"

docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysqldump -uroot -h127.0.0.1 -P3307 --single-transaction --routines --triggers --databases "$MYSQL_DATABASE"' | gzip > "$ARCHIVO"

# Un volcado vacio o sin el cierre "Dump completed" es un respaldo roto: se avisa en vez de dejarlo pasar.
if ! gunzip -c "$ARCHIVO" | tail -n 5 | grep -q "Dump completed"; then
  rm -f "$ARCHIVO"
  echo "El respaldo fallo (el volcado esta incompleto); no se guardo ningun archivo." >&2
  exit 1
fi
echo "Respaldo guardado en $ARCHIVO"

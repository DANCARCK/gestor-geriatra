from django.db import connection


def columnasDeTabla(tabla):
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT COLUMN_NAME FROM information_schema.COLUMNS "
            "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = %s ORDER BY ORDINAL_POSITION",
            [tabla],
        )
        return [fila[0] for fila in cursor.fetchall()]

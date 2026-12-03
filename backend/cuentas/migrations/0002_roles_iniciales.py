from django.db import migrations

ROLES = ("administrador", "geriatra")


def crearRoles(apps, schemaEditor):
    Rol = apps.get_model("cuentas", "Rol")
    for nombre in ROLES:
        Rol.objects.get_or_create(nombre=nombre)


def eliminarRoles(apps, schemaEditor):
    Rol = apps.get_model("cuentas", "Rol")
    Rol.objects.filter(nombre__in=ROLES).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("cuentas", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(crearRoles, eliminarRoles),
    ]

-- Django crea una base "test_<nombre>" al correr `manage.py test`; el usuario de la app necesita permiso sobre ella.
GRANT ALL PRIVILEGES ON `test\_%`.* TO 'geriatria'@'%';
FLUSH PRIVILEGES;

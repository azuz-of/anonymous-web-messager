from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('messenger', '0002_alter_message_content'),
    ]

    operations = [
        migrations.AddField(
            model_name='message',
            name='is_ephemeral',
            field=models.BooleanField(default=False),
        ),
    ]

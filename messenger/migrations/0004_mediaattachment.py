from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('messenger', '0003_message_is_ephemeral'),
    ]

    operations = [
        migrations.CreateModel(
            name='MediaAttachment',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('kind', models.CharField(choices=[('audio', 'Audio')], default='audio', max_length=10)),
                ('encrypted_data', models.BinaryField()),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('room', models.ForeignKey(on_delete=models.deletion.CASCADE, related_name='attachments', to='messenger.room')),
                ('session', models.ForeignKey(null=True, on_delete=models.deletion.SET_NULL, related_name='attachments', to='messenger.session')),
            ],
            options={
                'db_table': 'media_attachments',
                'ordering': ['-created_at'],
                'indexes': [models.Index(fields=['room', 'created_at'], name='media_atta_room_id_created_idx')],
            },
        ),
        migrations.AddField(
            model_name='message',
            name='attachment',
            field=models.ForeignKey(blank=True, null=True, on_delete=models.deletion.SET_NULL, related_name='messages', to='messenger.mediaattachment'),
        ),
    ]

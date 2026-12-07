import test from 'node:test'
import assert from 'node:assert/strict'
import { confirmDialog, closeDialog, dialogRequest } from '../src/services/dialogService.js'

test('el diálogo devuelve la decisión y conserva una sola confirmación activa', async () => {
  const first = confirmDialog({ title: 'Eliminar' })
  assert.equal(dialogRequest.value.title, 'Eliminar')
  assert.equal(await confirmDialog({ title: 'Otro' }), false)
  closeDialog(true)
  assert.equal(await first, true)
  assert.equal(dialogRequest.value, null)
  const cancelled = confirmDialog({ title: 'Cancelar' })
  closeDialog(false)
  assert.equal(await cancelled, false)
})

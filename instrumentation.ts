export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { migrar } = await import('./lib/db')
    try {
      await migrar()
    } catch (e) {
      // Sem isto o Next continua de pé sem funcionar; saindo, o Docker reinicia até o banco responder.
      console.error('Não foi possível preparar o banco. Confira DATABASE_URL.', e)
      process.exit(1)
    }
  }
}

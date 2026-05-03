import { config } from 'dotenv'
import { join } from 'node:path'

/** Load `backend/.env` when present (cwd should be the `backend/` folder). */
config({ path: join(process.cwd(), '.env') })

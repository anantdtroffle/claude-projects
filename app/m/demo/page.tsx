/**
 * /m/demo — redirect to the seeded demo menu.
 */
import { redirect } from 'next/navigation'

export default function DemoRedirect() {
  redirect('/m/blue-cafe/full-menu')
}

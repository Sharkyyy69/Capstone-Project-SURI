// Where each kind of account lands after signing in.
export function homePathFor(user) {
  return user?.role === 'admin' ? '/admin' : '/dashboard';
}

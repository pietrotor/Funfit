import Cookies from 'js-cookie'

// The backend reads the raw JWT from the `authorization` header. The token is
// read on every call because it changes when the user logs in again.
export const getAuthHeaders = (): Record<string, string> => {
  const token = Cookies.get('sao-sess')
  return token ? { authorization: token } : {}
}

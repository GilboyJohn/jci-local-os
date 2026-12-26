export const baseRole = 'applicant'
export const staffRole = 'officer'
export const scopedRoles = ['member', staffRole]
export const site = 'jci'
export const locations = (state) =>
  state.orgs.map(({ id, name }) => ({ id, name }))

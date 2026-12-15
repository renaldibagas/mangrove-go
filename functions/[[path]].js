import { app } from '../api.js'

export const onRequest = ({request,env}) => app.fetch(request,env)

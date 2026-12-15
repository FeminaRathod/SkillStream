import React from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google'
import { setToken, setLoading } from '../../redux/slices/authReducer'
import { setUser } from '../../redux/slices/profileReducer'
import { auth } from '../../../services/apis'
import { apiConnector } from '../../../services/apiConnector'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

const GoogleSignIn = ({ formtype }) => {
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const isSignup = formtype !== 'login'

    async function handleGoogleLogin({ credential }) {
        dispatch(setLoading(true))
        try {
            const { data } = await apiConnector('POST', auth.GOOGLE_LOGIN_API, { credential })

            dispatch(setToken(data.token))
            dispatch(setUser(data.user))
            localStorage.setItem('token', data.token)
            localStorage.setItem('user', JSON.stringify(data.user))

            toast.success('Login Successful')
            navigate('/dashboard')
        } catch (e) {
            toast.error(e.response?.data?.message || 'Google sign-in failed')
        }
        dispatch(setLoading(false))
    }

    // Without a Client ID the button cannot work, so do not show it
    if (!GOOGLE_CLIENT_ID) return null

    return (
        <>
            {/* OR Divider */}
            <div className="flex items-center my-6 gap-3">
                <div className="flex-1 h-px bg-richblack-700" />
                <p className="text-richblack-700 text-sm font-medium">OR</p>
                <div className="flex-1 h-px bg-richblack-700" />
            </div>

            <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
                {/* colorScheme stops a white box showing behind Google's button */}
                <div className="flex justify-center min-h-[44px]" style={{ colorScheme: 'light' }}>
                    <GoogleLogin
                        onSuccess={handleGoogleLogin}
                        onError={() => toast.error('Google sign-in failed')}
                        text={isSignup ? 'signup_with' : 'signin_with'}
                        theme="filled_black"
                        size="large"
                        width="280"
                    />
                </div>
            </GoogleOAuthProvider>

            {isSignup && (
                <p className="mt-3 text-center text-xs text-richblack-300">
                    New Google accounts join as a Student. To teach, use the form above.
                </p>
            )}
        </>
    )
}

export default GoogleSignIn

import User from "../models/user.model.js"
import bcrypt from "bcryptjs"
import genToken from "../utils/token.js"
import { sendOtpMail } from "../utils/mail.js"

export const signUp = async (req, res) => {
    try {
        const { fullName, email, password, mobile, role } = req.body

        if (!fullName || !email || !password || !mobile || !role) {
            return res.status(400).json({
                message: "All fields are required."
            })
        }

        const normalizedEmail = email.trim().toLowerCase()
        const normalizedMobile = mobile.toString().trim()

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters."
            })
        }

        if (normalizedMobile.length < 10) {
            return res.status(400).json({
                message: "Mobile number must be at least 10 digits."
            })
        }

        let user = await User.findOne({ email: normalizedEmail })

        if (user) {
            return res.status(400).json({
                message: "User already exists."
            })
        }

        const hashedPassword = await bcrypt.hash(password, 10)

        user = await User.create({
            fullName: fullName.trim(),
            email: normalizedEmail,
            role,
            mobile: normalizedMobile,
            password: hashedPassword
        })

        const token = await genToken(user._id)

        res.cookie("token", token, {
            httpOnly: true,
            secure: true,
            sameSite: "none",
            maxAge: 7 * 24 * 60 * 60 * 1000
        })

        const userResponse = user.toObject()
        delete userResponse.password

        return res.status(201).json(userResponse)

    } catch (error) {
        console.error("Signup Error:", error)

        return res.status(500).json({
            message: "Signup failed."
        })
    }
}

export const signIn = async (req, res) => {
    try {
        const { email, password } = req.body

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required."
            })
        }

        const normalizedEmail = email.trim().toLowerCase()

        const user = await User.findOne({ email: normalizedEmail })

        if (!user) {
            return res.status(400).json({
                message: "User does not exist."
            })
        }

        const isMatch = await bcrypt.compare(password, user.password)

        if (!isMatch) {
            return res.status(400).json({
                message: "Incorrect password."
            })
        }

        const token = await genToken(user._id)

        res.cookie("token", token, {
            httpOnly: true,
            secure: true,
            sameSite: "none",
            maxAge: 7 * 24 * 60 * 60 * 1000
        })

        const userResponse = user.toObject()
        delete userResponse.password

        return res.status(200).json(userResponse)

    } catch (error) {
        console.error("Signin Error:", error)

        return res.status(500).json({
            message: "Signin failed."
        })
    }
}

export const signOut = async (req, res) => {
    try {
        res.clearCookie("token", {
            httpOnly: true,
            secure: true,
            sameSite: "none"
        })

        return res.status(200).json({
            message: "Logged out successfully."
        })

    } catch (error) {
        console.error("Signout Error:", error)

        return res.status(500).json({
            message: "Signout failed."
        })
    }
}

export const sendOtp = async (req, res) => {
    try {
        const { email } = req.body

        if (!email) {
            return res.status(400).json({
                message: "Email is required."
            })
        }

        const normalizedEmail = email.trim().toLowerCase()
        const user = await User.findOne({ email: normalizedEmail })

        if (!user) {
            return res.status(400).json({
                message: "User does not exist."
            })
        }

        const otp = Math.floor(1000 + Math.random() * 9000).toString()

        user.resetOtp = otp
        user.otpExpires = Date.now() + 5 * 60 * 1000
        user.isOtpVerified = false

        await user.save()
        await sendOtpMail(normalizedEmail, otp)

        return res.status(200).json({
            message: "OTP sent successfully."
        })

    } catch (error) {
        console.error("Send OTP Error:", error)

        return res.status(500).json({
            message: "Send OTP failed."
        })
    }
}

export const verifyOtp = async (req, res) => {
    try {
        const { email, otp } = req.body

        if (!email || !otp) {
            return res.status(400).json({
                message: "Email and OTP are required."
            })
        }

        const normalizedEmail = email.trim().toLowerCase()
        const user = await User.findOne({ email: normalizedEmail })

        if (!user || user.resetOtp != otp || !user.otpExpires || user.otpExpires < Date.now()) {
            return res.status(400).json({
                message: "Invalid or expired OTP."
            })
        }

        user.isOtpVerified = true
        user.resetOtp = undefined
        user.otpExpires = undefined

        await user.save()

        return res.status(200).json({
            message: "OTP verified successfully."
        })

    } catch (error) {
        console.error("Verify OTP Error:", error)

        return res.status(500).json({
            message: "Verify OTP failed."
        })
    }
}

export const resetPassword = async (req, res) => {
    try {
        const { email, newPassword } = req.body

        if (!email || !newPassword) {
            return res.status(400).json({
                message: "Email and new password are required."
            })
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters."
            })
        }

        const normalizedEmail = email.trim().toLowerCase()
        const user = await User.findOne({ email: normalizedEmail })

        if (!user || !user.isOtpVerified) {
            return res.status(400).json({
                message: "OTP verification required."
            })
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10)

        user.password = hashedPassword
        user.isOtpVerified = false

        await user.save()

        return res.status(200).json({
            message: "Password reset successfully."
        })

    } catch (error) {
        console.error("Reset Password Error:", error)

        return res.status(500).json({
            message: "Password reset failed."
        })
    }
}

export const googleAuth = async (req, res) => {
    try {
        const { fullName, email, mobile, role } = req.body

        if (!fullName || !email || !role) {
            return res.status(400).json({
                message: "Full name, email and role are required."
            })
        }

        const normalizedEmail = email.trim().toLowerCase()

        let user = await User.findOne({ email: normalizedEmail })

        if (!user) {
            user = await User.create({
                fullName: fullName.trim(),
                email: normalizedEmail,
                mobile,
                role
            })
        }

        const token = await genToken(user._id)

        res.cookie("token", token, {
            httpOnly: true,
            secure: true,
            sameSite: "none",
            maxAge: 7 * 24 * 60 * 60 * 1000
        })

        const userResponse = user.toObject()
        delete userResponse.password

        return res.status(200).json(userResponse)

    } catch (error) {
        console.error("Google Auth Error:", error)

        return res.status(500).json({
            message: "Google authentication failed."
        })
    }
}


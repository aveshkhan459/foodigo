
import User from "../models/user.model.js"

export const getCurrentUser = async (req, res) => {
    try {
        const userId = req.userId

        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" })
        }

        const user = await User.findById(userId)

        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        return res.status(200).json(user)

    } catch (error) {
        console.error("Get Current User Error:", error)

        return res.status(500).json({
            message: "Internal Server Error",
            error: error.message
        })
    }
}

export const updateUserLocation = async (req, res) => {
    try {
        const { lat, lon } = req.body

        if (!req.userId) {
            return res.status(401).json({
                message: "Unauthorized"
            })
        }

        if (lat === undefined || lon === undefined) {
            return res.status(400).json({
                message: "Latitude and Longitude are required"
            })
        }

        const user = await User.findByIdAndUpdate(
            req.userId,
            {
                location: {
                    type: "Point",
                    coordinates: [lon, lat]
                }
            },
            { new: true }
        )

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            })
        }

        return res.status(200).json({
            message: "Location updated"
        })

    } catch (error) {
        console.error("Update Location Error:", error)

        return res.status(500).json({
            message: "Internal Server Error",
            error: error.message
        })
    }
}


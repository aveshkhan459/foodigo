
import Shop from "../models/shop.model.js"
import uploadOnCloudinary from "../utils/cloudinary.js"

export const createEditShop = async (req, res) => {
    try {
        const { name, city, state, address } = req.body

        if (!name || !city || !state || !address) {
            return res.status(400).json({
                message: "name, city, state and address are required"
            })
        }

        let image

        if (req.file) {
            image = await uploadOnCloudinary(req.file.path)
        }

        let shop = await Shop.findOne({ owner: req.userId })

        if (!shop) {
            shop = await Shop.create({
                name,
                city,
                state,
                address,
                image,
                owner: req.userId
            })
        } else {
            shop.name = name
            shop.city = city
            shop.state = state
            shop.address = address

            if (image) {
                shop.image = image
            }

            await shop.save()
        }

        await shop.populate("owner")
        await shop.populate({
            path: "items",
            options: { sort: { updatedAt: -1 } }
        })

        return res.status(200).json(shop)

    } catch (error) {
        console.error("Create/Edit Shop Error:", error)

        return res.status(500).json({
            message: "Create/Edit Shop Failed"
        })
    }
}

export const getMyShop = async (req, res) => {
    try {
        const shop = await Shop.findOne({ owner: req.userId })
            .populate("owner")
            .populate({
                path: "items",
                options: { sort: { updatedAt: -1 } }
            })

        if (!shop) {
            return res.status(200).json(null)
        }

        return res.status(200).json(shop)

    } catch (error) {
        console.error("Get My Shop Error:", error)

        return res.status(500).json({
            message: "Get My Shop Failed"
        })
    }
}

export const getShopByCity = async (req, res) => {
    try {
        const { city } = req.params

        if (!city || !city.trim()) {
            return res.status(400).json({
                message: "City is required"
            })
        }

        const shops = await Shop.find({
            city: {
                $regex: `^${city.trim()}$`,
                $options: "i"
            }
        }).populate("items")

        return res.status(200).json(shops)

    } catch (error) {
        console.error("Get Shop By City Error:", error)

        return res.status(500).json({
            message: "Get Shop By City Failed"
        })
    }
}


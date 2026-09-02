
import Item from "../models/item.model.js"
import Shop from "../models/shop.model.js"
import uploadOnCloudinary from "../utils/cloudinary.js"

export const addItem = async (req, res) => {
    try {
        const { name, category, foodType, price } = req.body

        if (!name || !category || !foodType || price === undefined) {
            return res.status(400).json({
                message: "All item fields are required."
            })
        }

        let image
        if (req.file) {
            image = await uploadOnCloudinary(req.file.path)
        }

        const shop = await Shop.findOne({ owner: req.userId })

        if (!shop) {
            return res.status(400).json({ message: "Shop not found." })
        }

        const item = await Item.create({
            name,
            category,
            foodType,
            price,
            image,
            shop: shop._id
        })

        shop.items.push(item._id)
        await shop.save()

        await shop.populate("owner")
        await shop.populate({
            path: "items",
            options: { sort: { updatedAt: -1 } }
        })

        return res.status(201).json(shop)

    } catch (error) {
        console.error("Add Item Error:", error)

        return res.status(500).json({
            message: "Failed to add item."
        })
    }
}

export const editItem = async (req, res) => {
    try {
        const itemId = req.params.itemId
        const { name, category, foodType, price } = req.body

        let image
        if (req.file) {
            image = await uploadOnCloudinary(req.file.path)
        }

        const updateData = {
            name,
            category,
            foodType,
            price
        }

        if (image) {
            updateData.image = image
        }

        const item = await Item.findByIdAndUpdate(
            itemId,
            updateData,
            { new: true, runValidators: true }
        )

        if (!item) {
            return res.status(404).json({
                message: "Item not found."
            })
        }

        const shop = await Shop.findOne({ owner: req.userId }).populate({
            path: "items",
            options: { sort: { updatedAt: -1 } }
        })

        return res.status(200).json(shop)

    } catch (error) {
        console.error("Edit Item Error:", error)

        return res.status(500).json({
            message: "Failed to edit item."
        })
    }
}

export const getItemById = async (req, res) => {
    try {
        const itemId = req.params.itemId

        const item = await Item.findById(itemId)

        if (!item) {
            return res.status(404).json({
                message: "Item not found."
            })
        }

        return res.status(200).json(item)

    } catch (error) {
        console.error("Get Item Error:", error)

        return res.status(500).json({
            message: "Failed to get item."
        })
    }
}

export const deleteItem = async (req, res) => {
    try {
        const itemId = req.params.itemId

        const item = await Item.findByIdAndDelete(itemId)

        if (!item) {
            return res.status(404).json({
                message: "Item not found."
            })
        }

        const shop = await Shop.findOne({ owner: req.userId })

        if (!shop) {
            return res.status(404).json({
                message: "Shop not found."
            })
        }

        shop.items = shop.items.filter(
            i => i.toString() !== item._id.toString()
        )

        await shop.save()

        await shop.populate({
            path: "items",
            options: { sort: { updatedAt: -1 } }
        })

        return res.status(200).json(shop)

    } catch (error) {
        console.error("Delete Item Error:", error)

        return res.status(500).json({
            message: "Failed to delete item."
        })
    }
}

export const getItemByCity = async (req, res) => {
    try {
        const { city } = req.params

        if (!city || !city.trim()) {
            return res.status(400).json({
                message: "City is required."
            })
        }

        const shops = await Shop.find({
            city: {
                $regex: `^${city.trim()}$`,
                $options: "i"
            }
        })

        const shopIds = shops.map(shop => shop._id)

        if (shopIds.length === 0) {
            return res.status(200).json([])
        }

        const items = await Item.find({
            shop: { $in: shopIds }
        })

        return res.status(200).json(items)

    } catch (error) {
        console.error("Get Item By City Error:", error)

        return res.status(500).json({
            message: "Failed to get items by city."
        })
    }
}

export const getItemsByShop = async (req, res) => {
    try {
        const { shopId } = req.params

        const shop = await Shop.findById(shopId).populate("items")

        if (!shop) {
            return res.status(404).json({
                message: "Shop not found."
            })
        }

        return res.status(200).json({
            shop,
            items: shop.items
        })

    } catch (error) {
        console.error("Get Items By Shop Error:", error)

        return res.status(500).json({
            message: "Failed to get items by shop."
        })
    }
}

export const searchItems = async (req, res) => {
    try {
        const { query, city } = req.query

        if (!query || !city) {
            return res.status(400).json({
                message: "Query and city are required."
            })
        }

        const shops = await Shop.find({
            city: {
                $regex: `^${city.trim()}$`,
                $options: "i"
            }
        })

        const shopIds = shops.map(shop => shop._id)

        if (shopIds.length === 0) {
            return res.status(200).json([])
        }

        const items = await Item.find({
            shop: { $in: shopIds },
            $or: [
                { name: { $regex: query, $options: "i" } },
                { category: { $regex: query, $options: "i" } }
            ]
        }).populate("shop", "name image")

        return res.status(200).json(items)

    } catch (error) {
        console.error("Search Item Error:", error)

        return res.status(500).json({
            message: "Failed to search items."
        })
    }
}

export const rating = async (req, res) => {
    try {
        const { itemId, rating } = req.body

        if (!itemId || rating === undefined) {
            return res.status(400).json({
                message: "Item ID and rating are required."
            })
        }

        if (rating < 1 || rating > 5) {
            return res.status(400).json({
                message: "Rating must be between 1 and 5."
            })
        }

        const item = await Item.findById(itemId)

        if (!item) {
            return res.status(404).json({
                message: "Item not found."
            })
        }

        const newCount = item.rating.count + 1
        const newAverage =
            (item.rating.average * item.rating.count + Number(rating)) /
            newCount

        item.rating.count = newCount
        item.rating.average = newAverage

        await item.save()

        return res.status(200).json({
            rating: item.rating
        })

    } catch (error) {
        console.error("Rating Error:", error)

        return res.status(500).json({
            message: "Failed to update rating."
        })
    }
}


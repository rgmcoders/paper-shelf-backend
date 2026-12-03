import Article from "../model/Article.js";
import Notification from "../model/Notification.js";
import { v2 as cloudinary } from "cloudinary";

// 1. Signed-in user creates an article (default: pending)
export const createArticle = async (req, res) => {
  try {
    if (req.user.status === "block") {
      return res.status(403).json({ message: "Your account is blocked" });
    }

    const { title, content } = req.body;
    if (!title || !content) {
      return res.status(400).json({ message: "Title and content are required" });
    }
console.log(req.file);

    const article = await Article.create({
      title,
      content,
      author: req.user._id,
      status: "pending",
      image: req.file
        ? { url: req.file.path, publicId: req.file.filename }
        : { url: "", publicId: "" },
    });

    const populatedArticle = await article.populate("author", "name email");

    res.status(201).json({
      message: "Article submitted and waiting for admin approval",
      article: populatedArticle,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 2. Public feed: sirf approved articles
export const getApprovedArticles = async (req, res) => {
  try {
    const articles = await Article.find({ status: "approved" })
      .populate("author", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({ articles });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// 3. Single article (approved sabko dikhega; pending/rejected sirf author ya admin ko)
export const getArticleById = async (req, res) => {
  try {
    const article = await Article.findById(req.params.id).populate(
      "author",
      "name email"
    );

    if (!article) {
      return res.status(404).json({ message: "Article not found" });
    }

    const isAuthor =
      req.user && article.author._id.toString() === req.user._id.toString();
    const isAdmin = req.user && req.user.role === "admin";

    if (article.status !== "approved" && !isAuthor && !isAdmin) {
      return res.status(403).json({ message: "Article is not published yet" });
    }

    res.status(200).json({ article });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// 4. Current user ke apne articles
export const getMyArticles = async (req, res) => {
  try {
    const articles = await Article.find({ author: req.user._id })
      .populate("author", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({ articles });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 5. Admin: sab articles ya status filter (?status=pending|approved|rejected)
export const getAllArticlesForAdmin = async (req, res) => {
  try {
    console.log(" >>>>>>>>>>>>> :  getAllArticlesForAdmin call  " );
    const filter = {};
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const articles = await Article.find(filter)
      .populate("author", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({ articles });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 6. Admin: article status update + author ke liye notification create
export const updateArticleStatus = async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;
    const allowedStatuses = ["pending", "approved", "rejected"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const article = await Article.findById(req.params.id);
    if (!article) {
      return res.status(404).json({ message: "Article not found" });
    }

    article.status = status;
    article.rejectionReason = status === "rejected" ? rejectionReason || "" : "";
    await article.save();

    const populatedArticle = await article.populate("author", "name email");

    const message =
      status === "approved"
        ? `Your article "${article.title}" has been approved and published!`
        : status === "rejected"
        ? `Your article "${article.title}" was rejected.${
            article.rejectionReason ? ` Reason: ${article.rejectionReason}` : ""
          }`
        : `Your article "${article.title}" status was changed to pending.`;

    const notification = await Notification.create({
      recipient: article.author,
      article: article._id,
      message,
      status,
    });

    res.status(200).json({
      message: `Article marked as ${status}`,
      article: populatedArticle,
      notification,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 7. Delete article (author ya admin)
export const deleteArticle = async (req, res) => {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) {
      return res.status(404).json({ message: "Article not found" });
    }

    const isAuthor = article.author.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "admin";

    if (!isAuthor && !isAdmin) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (article.image?.publicId) {
      await cloudinary.uploader.destroy(article.image.publicId);
    }

    await article.deleteOne();

    res.status(200).json({ message: "Article deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
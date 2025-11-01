const ffmpeg = require('fluent-ffmpeg');
const Patient = require('../models/Patient');

const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Trimming function
const trimVideo = async (req, res) => {
  const { patientId, videoId, startTime, endTime } = req.body;

  try {
    const patient = await Patient.findOne({ patientId });

    const video = patient.videos.id(videoId);
    const inputPath = video.filePath;  // Path of the original video

    const trimmedFilename = `trimmed-${Date.now()}.mp4`;
    const trimmedFilePath = `uploads/${trimmedFilename}`;

    // Using ffmpeg to trim the video
    ffmpeg(inputPath)
      .setStartTime(startTime)
      .setDuration(endTime - startTime)
      .save(trimmedFilePath)
      .on('end', async () => {
        // Save the trimmed video details
        patient.videos.push({
          filename: trimmedFilename,
          filePath: trimmedFilePath,
          startTime,
          endTime,
          isTrimmed: true
        });

        await patient.save();

        res.json({ message: 'Video trimmed successfully!', video: trimmedFilename });
      })
      .on('error', (err) => {
        console.error(err);
        res.status(500).json({ message: 'Video trimming failed' });
      });
  } catch (error) {
    res.status(500).json({ message: 'Error occurred during video trimming', error });
  }
};


// Function to convert video to images with 2 frames per second
const convertVideoToImages = async (videoFilePath) => {
  return new Promise((resolve, reject) => {
    const outputDir = path.join(__dirname, "../uploads/images", path.basename(videoFilePath, path.extname(videoFilePath))); // Directory to save images

    // Create the output directory if it doesn't exist
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Use FFmpeg to extract 2 frames per second from the video
    ffmpeg(videoFilePath)
      .outputOptions("-vf", "fps=24") // Set frame rate to 24 frames per second
      .on("end", () => {
        console.log("Video has been converted into images successfully.");
        fs.readdir(outputDir, (err, files) => {
          if (err) reject(err);
          const imageFiles = files.map((file) => path.join(outputDir, file));
          // resolve(imageFiles); // Return the list of image paths
          resolve({ imageFiles, outputDir }); // Return both image files and output directory
        });
      })
      .on("error", (err) => {
        console.error("Error processing video: ", err);
        reject(err);
      })
      .save(`${outputDir}/image-%04d.png`); // Output images with a format like image-0001.png
  });
};

const convertImagesToVideo = (imagesDir) => {
  return new Promise((resolve, reject) => {
    const outputVideoPath = path.join(imagesDir, "output_video.mp4");

    ffmpeg()
      .input(path.join(imagesDir, 'image-%04d.png'))  // Input images
      .outputOptions(['-c:v libx264', '-vf fps=24'])  // Video encoding options
      .on('end', () => {
        console.log("Images successfully converted to video");
        resolve(outputVideoPath);  // Return the path to the output video
      })
      .on('error', (err) => {
        console.error("Error converting images to video:", err);
        reject(err);
      })
      .save(outputVideoPath);  // Save the output video
  });
};



// Export all functions
module.exports = { trimVideo, convertVideoToImages, convertImagesToVideo };

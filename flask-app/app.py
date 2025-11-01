from flask import Flask, request, jsonify
import os
import numpy as np
from model.nbi_model import nbi_process_images

app = Flask(__name__)

# Home route
@app.route('/')
def home():
    return "Welcome to the Flask AI processing server!"

# Route to process images through AI model
@app.route('/aiprocess/nbi', methods=['POST'])
def nbi_process_images_route():
    # Expecting the directory of images in the request
    data = request.json
    images_directory = data['image_dir']  # Get image directory

    # Assuming your model processes images and returns output images
    aiprocessed_images_dir = nbi_process_images(images_directory)

    return jsonify({
        'message': 'Processing completed',
        'processed_dir': aiprocessed_images_dir  # Return the directory of aiprocessed images
    })

# Run Flask server
if __name__ == '__main__':
    app.run(host='127.0.1.1', port=5000, debug=True)  # Enable debug mode

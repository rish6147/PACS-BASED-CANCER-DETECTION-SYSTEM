import os
import numpy as np
import cv2

# Load the NBI lookup table (ensure this file is in the right directory)
nbi_table = np.load('nor_wli_nbi_table.npy')

# Function to perform NBI conversion
def transfer_by_table(img, table):
    temp_img = img.reshape(-1, 3).astype(int)
    img_keys = temp_img[:,0] + np.left_shift(temp_img[:,1], 8) + np.left_shift(temp_img[:,2], 16)
    img_values = table[img_keys]
    
    img_r = img_values.astype('uint8')
    img_g = np.right_shift(img_values, 8).astype('uint8')
    img_b = np.right_shift(img_values, 16).astype('uint8')
    
    img_trans = np.column_stack((img_r, img_g, img_b))
    img_trans = img_trans.reshape(img.shape)
    
    return img_trans

# Function to convert WLI (White Light Imaging) to NBI
def wli_to_nbi(wli, trans_table):
    image_rgb = cv2.cvtColor(wli, cv2.COLOR_BGR2RGB)
    pred_img = transfer_by_table(image_rgb, trans_table)
    pred_img_bgr = cv2.cvtColor(pred_img, cv2.COLOR_RGB2BGR)
    return pred_img_bgr

# Function to process all images in a given directory and save them as NBI-processed images
def nbi_process_images(image_dir):
    output_dir = os.path.join(image_dir, 'aiprocessed')  # Folder to save processed images
    os.makedirs(output_dir, exist_ok=True)

    valid_image_extensions = ['.png', '.jpg', '.jpeg', '.gif']  # Supported image formats

    for image_file in os.listdir(image_dir):
        img_path = os.path.join(image_dir, image_file)
        print("Processing image:", img_path)  # Debugging

        if os.path.isfile(img_path) and any(img_path.lower().endswith(ext) for ext in valid_image_extensions):
            # Read the image using OpenCV
            image = cv2.imread(img_path)

            if image is not None:
                # Perform NBI conversion
                nbi_image = wli_to_nbi(image, nbi_table)

                # Save processed image to output directory
                output_image_path = os.path.join(output_dir, f'{image_file}')
                cv2.imwrite(output_image_path, nbi_image)
                print(f"Saved processed image: {output_image_path}")
            else:
                print(f"Failed to read image: {img_path}")
        else:
            print(f"Skipping non-image file: {img_path}")

    return output_dir  # Return the path to the processed images folder

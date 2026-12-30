import numpy as np
import cv2 as cv
import mediapipe as mp


def track(path, task):
    vision = mp.tasks.vision
    options = vision.FaceLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=str(task)),
        running_mode=vision.RunningMode.VIDEO, num_faces=1,
        min_face_detection_confidence=.4, min_face_presence_confidence=.4)
    video = cv.VideoCapture(str(path))
    fps = video.get(cv.CAP_PROP_FPS)
    with vision.FaceLandmarker.create_from_options(options) as model:
        i = 0
        while True:
            ok, frame = video.read()
            if not ok:
                break
            rgb = cv.cvtColor(frame, cv.COLOR_BGR2RGB)
            image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
            result = model.detect_for_video(image, round(1000*i/fps))
            h, w = frame.shape[:2]
            points = np.array([(p.x*w,p.y*h) for p in result.face_landmarks[0]]) if result.face_landmarks else None
            yield i/fps, frame, points
            i += 1
    video.release()

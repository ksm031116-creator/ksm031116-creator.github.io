---
period: 2026.04.01 – 2026.11.30
team: 1 professor · 3 master’s students · 4 undergraduates
role: 2D LiDAR SLAM and autonomous navigation
robot: TurtleBot3 Burger with front forks and a camera
roles:
  - [Official team role, I was responsible for 2D LiDAR SLAM and autonomous navigation.]
  - [Computer vision, 'I built the controller that detects the pallet, estimates its pose from RGB keypoints using solvePnP, and approaches it before handing over control at a set distance.']
  - [Teammates, 'After handoff, my teammates handled alignment using ToF depth data and fork insertion.']
system:
  - [Robot, TurtleBot3 Burger · Raspberry Pi 4 · ROS 2 Humble]
  - [Sensors, LDS-02 2D LiDAR · MaixSense A075V ToF RGB-D camera]
  - [Server, GPU server · ROS 2 Jazzy]
  - [Pallet, 3D-printed scale model of a pallet]
pipeline: The robot sends LDS-02 scans to the server, where scan_normalizer feeds the mapping and navigation pipeline with slam_toolbox and Nav2.
slam:
  - The LDS-02 returned between 223 and 227 points per revolution. SLAM rejected scans when the count changed. I wrote a node called **scan_normalizer** to produce **360 points** per revolution.
  - I tuned slam_toolbox to build the map and used AMCL to estimate the robot’s position. Nav2 handled path planning and navigation, and explore_lite guided autonomous exploration.
  - I switched the robot and server to the same ROS middleware, cyclonedds, and synchronized their clocks. The two clips show autonomous exploration and navigation to a selected goal.
publication:
  title: Asymmetric Polygonal Footprint Design for an Autonomous Forklift
  credit: and 2 co-authors
  event: 2026 KIISC Chungcheong Branch Conference · Poster presentation · 2026.09.22
footprint:
  problem: The default circular footprint left the tips of the forks exposed, leading to collisions. A circle large enough to cover the forks was too wide for narrow passages.
  method: I kept a radius of 10.5 cm at the sides and rear and extended **only the front to 19.5 cm**. I applied the same 6-vertex polygon to the costmap and Collision Monitor.
  result: We ran 3 scenarios 5 times each in Gazebo and on the robot. Only the asymmetric polygon **prevented collisions and allowed the robot through a 32 cm passage**.
  dimensions: Side and top views of the robot showing the dimensions of the front forks
  diagram: The default circle, the enlarged circle and the asymmetric polygon extended at the front
  collision: Forward speed versus obstacle distance for the circular and asymmetric footprints
  clearance: Stopping clearance
  margins:
    - [Design margin, 5.5 cm]
    - [Gazebo, 5.5 cm]
    - [Physical robot, About 6.2 cm]
columns: [Date, Stage, Key change, Result]
attempts:
  - ['8/12', RGB-only approach, First attempt, The robot stalled during the approach.]
  - - '8/14'
    - Cause analysis
    - I tested the hypothesis that yaw estimates based on the ToF hole pattern break down at about 5.3°. I switched to RGB PnP to estimate the pose for alignment.
    - Implemented in code but not tested on the robot.
  - - '8/15'
    - Server controller revision
    - Axis convergence
    - The robot docked in 5 of 9 cases that day. In the 21:01 session it docked in 4 of 5 attempts (80%), meeting the protocol’s success criterion.
  - - '8/15~16'
    - Port to Raspberry Pi
    - I used odom rotation to correct mirrored PnP solutions and incorporated line fitting with ToF data (v8).
    - '—'
  - - '8/28'
    - v12
    - Data freshness gate
    - Docking took 33.1 seconds from startup (target 90 seconds, v8 about 120 seconds). The robot docked in 1 of 5 attempts that day. The camera froze in 2 attempts, and the yaw sign reversed at close range in the other 2.
  - - '8/28'
    - Root cause
    - I built a watchdog and used its logs to confirm that undervoltage on the Pi caused the camera to freeze.
    - 'Proposed fix: an externally powered USB hub.'
  - - '9/04~10'
    - v8-rgb1
    - The controller used only RGB and odom, without depth, to approach within 25 cm and hand over control.
    - The controller passed 17/17 simulation tests. None of the 4 robot logs from 9/10 recorded a completed handoff. In 2 runs the controller reached the handoff check.
validation: YOLOv8m validation examples with separate bounding boxes for the pallet and its left and right openings
---
I recorded rosbag data from 13 angles and extracted 1,528 frames each for RGB, depth and aligned depth. I built a dataset of **1,094 images** with bounding boxes for 3 classes: `pallet`, `left_hole` and `right_hole`.

I trained YOLOv8m for 150 epochs. The best validation mAP50-95 was **0.987** on a **small dataset collected in the same environment**.

I also prepared 4-channel RGB-D inputs from the same 1,094 images but did not finish training the model on those inputs.

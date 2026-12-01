import { describe, expect, it } from 'vitest';
import { readBankFromDisk } from '../../scripts/read-bank';

/**
 * SPEC bölüm 5: her kategoride listelenen her kavram en az bir soruda geçmelidir.
 * Her kavram, o kategorideki soruların metninde (soru, şıklar, açıklamalar, etiketler) aranan
 * bir veya birkaç anahtar ifadeyle temsil edilir (büyük/küçük harf duyarsız).
 */
const CONCEPTS: Record<string, Record<string, string[]>> = {
  'ros2-core': {
    node: ['node'], topic: ['topic'], publisher: ['yayıncı', 'publisher'], subscriber: ['abone', 'subscriber'],
    'çoklu yayıncı/abone': ['birden çok yayıncı', 'iki yayıncı'], service: ['service'], action: ['action'],
    'msg/srv/action dosyaları': ['.msg', '.srv', '.action'], std_msgs: ['std_msgs'], geometry_msgs: ['geometry_msgs'],
    sensor_msgs: ['sensor_msgs'], nav_msgs: ['nav_msgs'], 'ros2 interface show': ['ros2 interface show'],
    declare_parameter: ['declare_parameter'], 'yaml parametre dosyası': ['yaml'], 'ros2 param get/set': ['ros2 param set', 'param get'],
    launch: ['launch'], 'launch argümanı': ['launch argümanı'], timer: ['timer'], callback: ['callback'], spin: ['spin'],
    executor: ['executor'], namespace: ['namespace'], remapping: ['remapping'],
    'log seviyeleri': ['debug', 'info', 'warn', 'error', 'fatal'], '/rosout': ['/rosout'], 'ros master': ['roscore', 'master'],
    dds: ['dds'], qos: ['qos'], 'gerçek zamanlılık': ['gerçek zamanlı'], 'ros2 node list/info': ['ros2 node list', 'ros2 node info'],
    'ros2 topic list/echo/hz/pub/info': ['ros2 topic list', 'ros2 topic echo', 'ros2 topic hz', 'ros2 topic pub', 'ros2 topic info'],
    'ros2 run': ['ros2 run'], 'ros2 launch': ['ros2 launch'],
  },
  'ros2-build': {
    'src/build/install/log': ['src/', 'build/', 'install/', 'log/'], git: ['git'], ament_cmake: ['ament_cmake'], ament_python: ['ament_python'],
    'package.xml': ['package.xml'], 'CMakeLists.txt': ['cmakelists.txt'], 'setup.py': ['setup.py'], 'entry points': ['entry point', 'entry_points'],
    'colcon build': ['colcon build'], '--symlink-install': ['symlink-install'], 'yeniden derleme': ['yeniden derle'],
    source: ['source'], AMENT_PREFIX_PATH: ['ament_prefix_path'], PYTHONPATH: ['pythonpath'], PATH: ['path'],
    'her yeni terminal': ['yeni terminal'], underlay: ['underlay'], overlay: ['overlay'], gölgeleme: ['gölgeler'], rosdep: ['rosdep'],
    get_package_share_directory: ['get_package_share_directory'], 'install/<paket>/share': ['share/'],
    docker: ['docker'], '--net=host': ['--net=host'], x11: ['x11'],
  },
  communication: {
    'publish/subscribe': ['publish/subscribe', 'yayın/abone'], middleware: ['ara katman'], rmw: ['rmw'], dds: ['dds'],
    discovery: ['keşif'], 'fast dds': ['fast dds'], 'cyclone dds': ['cyclone dds'], zenoh: ['zenoh'],
    reliable: ['reliable'], 'best effort': ['best effort'], volatile: ['volatile'], 'transient local': ['transient local'],
    history: ['history'], depth: ['depth'], 'qos uyumsuzluğu': ['uyumsuz'], ROS_DOMAIN_ID: ['ros_domain_id'],
    'shared memory': ['paylaşımlı bellek'], udp: ['udp'], multicast: ['multicast'], 'intra-process': ['intra-process'],
    'zero-copy': ['zero-copy'], 'can bus': ['can bus'], ecu: ['ecu'], arbitrasyon: ['arbitrasyon'], 'mesaj id': ['id'], köprü: ['köprü'],
  },
  tf: {
    frame: ['frame'], frame_id: ['frame_id'], stamp: ['stamp'], 'tek ebeveyn': ['tek ebeveyn'], döngü: ['döngü'],
    '/tf': ['/tf'], '/tf_static': ['/tf_static'], map: ['map'], odom: ['odom'], base_footprint: ['base_footprint'], base_link: ['base_link'],
    'map → odom': ['map → odom'], 'odom → base_link': ['odom → base_link'], 'rep-103': ['rep-103'], 'optik frame': ['optik frame'],
    robot_state_publisher: ['robot_state_publisher'], joint_state_publisher: ['joint_state_publisher'], '/joint_states': ['/joint_states'],
    urdf: ['urdf'], xacro: ['xacro'], fixed: ['fixed'], continuous: ['continuous'], revolute: ['revolute'],
    use_sim_time: ['use_sim_time'], '/clock': ['/clock'], 'zaman damgası': ['zaman damga'], tf2_echo: ['tf2_echo'], view_frames: ['view_frames'],
  },
  'tools-sim': {
    gazebo: ['gazebo'], urdf: ['urdf'], sdf: ['sdf'], diffdrive: ['diffdrive'], 'sensör plugin': ['sensör'],
    jointstatepublisher: ['jointstatepublisher'], ros_gz_bridge: ['ros_gz_bridge'], GZ_TO_ROS: ['gz_to_ros'], ROS_TO_GZ: ['ros_to_gz'],
    'gz.msgs.LaserScan': ['gz.msgs.laserscan'], rviz2: ['rviz2'], 'fixed frame': ['fixed frame'], robotmodel: ['robotmodel'],
    'tf display': ['tf'], laserscan: ['laserscan'], image: ['image'], pointcloud2: ['pointcloud2'], 'config kaydetme': ['.rviz'],
    'ros2 bag record': ['ros2 bag record'], 'ros2 bag play': ['ros2 bag play'], 'ros2 bag info': ['ros2 bag info'],
    rqt_graph: ['rqt_graph'], rqt_plot: ['rqt_plot'], 'sim-to-real': ['sim-to-real', 'simülasyon'],
  },
  sensors: {
    lidar: ['lidar'], 'time of flight': ['uçuş süresi'], '2d/3d': ['2d', '3d'], laserscan: ['laserscan'], pointcloud2: ['pointcloud2'],
    mono: ['mono'], stereo: ['stereo'], 'rgb-d': ['rgb-d'], zed: ['zed'], disparity: ['disparity'], paralaks: ['paralaks'],
    image: ['image'], camerainfo: ['camerainfo'], radar: ['radar'], doppler: ['doppler'], 'kötü hava': ['kötü hava'],
    imu: ['imu'], ivmeölçer: ['ivmeölçer'], jiroskop: ['jiroskop'], manyetometre: ['manyetometre'], bias: ['bias'], drift: ['kayma', 'drift'],
    gnss: ['gnss'], gps: ['gps'], glonass: ['glonass'], galileo: ['galileo'], beidou: ['beidou'], '4 uydu': ['dört'],
    multipath: ['multipath', 'çoklu yol'], tünel: ['tünel'], navsatfix: ['navsatfix'], rtk: ['rtk'], 'tekerlek enkoderi': ['enkoder'],
    ultrasonik: ['ultrasonik'], intrinsic: ['intrinsic', 'içsel'], extrinsic: ['extrinsic', 'dışsal'], ptp: ['ptp'],
    'zaman senkronizasyonu': ['senkron'], 'sensörlerin birbirini tamamlaması': ['tamamlar'],
  },
  perception: {
    'algılama katmanı': ['algılama'], 'nesne tespiti': ['nesne tespiti'], 'bounding box': ['bounding box', 'sınırlayıcı kutu'],
    sınıf: ['sınıf'], 'güven skoru': ['güven skoru'], yolo: ['yolo'], 'tek geçiş': ['tek bir ağ geçişi', 'tek geçiş'],
    'önceden eğitilmiş': ['önceden eğitilmiş'], 'fine-tuning': ['fine-tuning'], 'transfer learning': ['transfer'], 'sıfırdan eğitim': ['sıfırdan'],
    precision: ['precision'], recall: ['recall'], map: ['map'], iou: ['iou'], tracking: ['takip'], 'voxel filtresi': ['voxel'],
    ransac: ['ransac'], 'euclidean kümeleme': ['euclidean'], 'sensör füzyonu': ['füzyon'], 'lidar-kamera': ['lidar–kamera'],
    'erken füzyon': ['erken'], 'geç füzyon': ['geç'],
  },
  localization: {
    'tekerlek odometrisi': ['tekerlek odometrisi'], 'görsel odometri': ['görsel odometri'], 'lidar odometrisi': ['lidar odometrisi'],
    'dead reckoning': ['dead reckoning'], drift: ['drift'], göreli: ['göreli'], mutlak: ['mutlak'], kalman: ['kalman'],
    predict: ['predict'], update: ['update'], 'kalman kazancı': ['kalman kazancı'], ekf: ['ekf'], ukf: ['ukf'],
    robot_localization: ['robot_localization'], 'odometri+imu+gnss': ['gnss'], slam: ['slam'], 'loop closure': ['döngü kapama'],
    slam_toolbox: ['slam_toolbox'], 'occupancy grid': ['occupancy grid'], pcd: ['pcd'], lanelet2: ['lanelet2'], amcl: ['amcl'],
    icp: ['icp'], ndt: ['ndt'], 'lokalizasyon kaybı': ['lokalizasyon'],
  },
  planning: {
    'global planlama': ['global planlama'], rota: ['rota'], dijkstra: ['dijkstra'], 'a*': ['a*'], 'f = g + h': ['g(n) + h(n)'],
    sezgisel: ['sezgisel'], waypoint: ['waypoint'], 'davranış planlama': ['davranış planlama'], fsm: ['sonlu durum makinesi'],
    'behavior tree': ['davranış ağacı'], 'maliyet fonksiyonu': ['maliyet fonksiyonu'], 'hareket planlama': ['hareket planlama'],
    'hybrid a*': ['hybrid a*'], rrt: ['rrt'], 'rrt*': ['rrt*'], frenet: ['frenet'], 'yörünge planlama': ['yörünge planla'],
    'hız/ivme sınırları': ['ivme sınır'], 'virajda hız sınırı': ['viraj'], 'path vs trajectory': ['trajectory'],
    'global vs local planlayıcı': ['yerel planlayıcı'], costmap: ['costmap'], inflation: ['inflation'], nav2: ['nav2'],
  },
  control: {
    'açık çevrim': ['açık çevrim'], 'kapalı çevrim': ['kapalı çevrim'], hata: ['hata'], pid: ['pid'], P: ['oransal'], I: ['integral'],
    D: ['türev'], 'integral windup': ['windup'], 'ayar sırası': ['ayar'], boylamsal: ['boylamsal'], yanal: ['yanal'],
    'pure pursuit': ['pure pursuit'], 'look-ahead': ['ileri bakış'], stanley: ['stanley'], 'cross-track': ['yanal sapma'],
    'heading error': ['yön hatası'], mpc: ['mpc'], unicycle: ['unicycle'], 'kinematik bicycle': ['kinematik bicycle'],
    'dinamik model': ['dinamik model'], diferansiyel: ['diferansiyel'], 'skid-steer': ['skid-steer'], ackermann: ['ackermann'],
    aktüatör: ['aktüatör'], 'drive-by-wire': ['drive-by-wire'], ecu: ['ecu'], 'geri bildirim': ['geri bildirim'],
    cmd_vel: ['cmd_vel'], twist: ['twist'], ackermanndrivestamped: ['ackermanndrivestamped'],
  },
  autonomy: {
    'algılama → ... → aktüatör zinciri': ['algılama', 'planlama', 'kontrol', 'aktüatör'], otomasyon: ['otomasyon'], otonomi: ['otonomi'],
    'sae seviyeleri': ['seviye 0', 'seviye 5'], odd: ['odd'], 'iso 26262': ['iso 26262'], yedeklilik: ['yedeklilik'],
    'güvenli durum': ['güvenli durum'], 'acil durdurma': ['acil durdurma'], 'modüler mimari': ['modüler'], 'uçtan uca': ['uçtan uca'],
    vla: ['vla'], autoware: ['autoware'], apollo: ['apollo'], 'cyber rt': ['cyber rt'], lanelet2: ['lanelet2'],
  },
};

const bank = readBankFromDisk();
/** Türkçe I/ı ile İngilizce terimler (örn. IMAGE → ımage) karışmasın diye ı → i eşlenir. */
const lower = (s: string) => s.toLocaleLowerCase('tr').replace(/ı/g, 'i');

describe('kavram kapsamı (SPEC bölüm 5)', () => {
  for (const [category, concepts] of Object.entries(CONCEPTS)) {
    const text = lower(
      bank.questions
        .filter((q) => q.category === category)
        .map((q) => [q.prompt, ...q.options, ...(q.optionExplanations ?? []), q.explanation, ...q.tags].join('\n'))
        .join('\n'),
    );
    it(`${category}: listelenen her kavram en az bir soruda geçer`, () => {
      const missing = Object.entries(concepts)
        .filter(([, keys]) => !keys.every((k) => text.includes(lower(k))))
        .map(([name]) => name);
      expect(missing).toEqual([]);
    });
  }
});

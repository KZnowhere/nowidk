import { label, type Copy, type Slug } from "./catalog";

export const notes: Record<Slug, Copy> = {
  "prism-shift": label(
    "Each color follows a ray through the triangle. The bend at each surface depends on the angle and refractive index. Set dispersion to zero for a single beam, then slowly increase it.",
    "เส้นแสงแต่ละสีเปลี่ยนทิศเมื่อผ่านผิวปริซึมตามมุมตกกระทบและดัชนีหักเห ลองตั้งการกระจายสีเป็นศูนย์เพื่อรวมแสงเป็นเส้นเดียวแล้วค่อย ๆ เพิ่มค่า",
  ),
  "coral-bloom": label(
    "The Gray–Scott model updates two fields on a grid. Draw on the pattern, then try feed 0.03 and removal 0.062. If the pattern fades, add fresh seeds or restart.",
    "แบบจำลองเกรย์–สกอตต์คำนวณค่าสองชุดบนตาราง ลองตั้งอัตราการเติม 0.03 และอัตราการสลาย 0.062 ถ้าลายหายไปให้ลากเพื่อเติมจุดใหม่หรือกดเริ่มภาพใหม่",
  ),
  "pendulum-choir": label(
    "Each oscillator completes one more cycle per simulated minute than its neighbor. Drag horizontally to change the time offset. Vertical movement changes the viewing angle.",
    "ลูกตุ้มแต่ละลูกแกว่งมากกว่าลูกข้างกันหนึ่งรอบต่อนาทีจำลอง ลากแนวนอนเพื่อเลื่อนเวลา หรือลากแนวตั้งเพื่อปรับมุมมอง",
  ),

  "gravity-well": label(
    "Each grain follows a circular orbit viewed at an angle. Its angular speed falls as the orbital radius grows. Shorten the trails and increase gravity to compare the inner and outer paths.",
    "ฝุ่นเคลื่อนที่เป็นวงกลมที่มองจากมุมเอียง ยิ่งอยู่ไกลจุดศูนย์กลาง ความเร็วเชิงมุมยิ่งต่ำ ลองลดความยาวหางแล้วเพิ่มแรงดึงดูดเพื่อเปรียบเทียบวงในกับวงนอก",
  ),
  "wave-terrain": label(
    "Several sine and cosine waves add up at each point on the grid. Raise the frequency to pack more peaks together. Tap twice to see ripples reinforce or cancel each other.",
    "ความสูงของแต่ละจุดมาจากผลรวมของคลื่นไซน์และโคไซน์หลายชุด เพิ่มความถี่เพื่อให้ยอดคลื่นชิดกัน แล้วแตะสองจุดเพื่อดูคลื่นเสริมหรือหักล้างกัน",
  ),
  "liquid-chrome": label(
    "A series of waves bends the coordinates used to sample bands of light and color. Set distortion to zero, then drag across the highlights to see the local twist around your pointer.",
    "คลื่นหลายชุดบิดพิกัดที่ใช้เลือกความสว่างและสี ลองตั้งความบิดเบี้ยวเป็นศูนย์แล้วลากผ่านแถบแสง จะเห็นลายบิดรอบตำแหน่งที่ลาก",
  ),
  "orbital-flux": label(
    "Each particle sits on a ribbon wrapped around a ring. Twist rotates the cross section as it travels around the ring. Compare +3 and −3 at the same spread, then turn the ring on its side.",
    "อนุภาคเรียงเป็นริบบิ้นรอบวงแหวน ค่าเกลียวกำหนดการหมุนของหน้าตัดไปตามวง ลองเทียบค่า +3 กับ −3 ที่ความกว้างเท่ากัน แล้วหมุนดูจากด้านข้าง",
  ),
  "strange-attractor": label(
    "Each step of the Lorenz equations sets the next point in three dimensions. The lights trace that path. Set sigma to 10, then move rho from 18 to 28 and compare the loops.",
    "สมการลอเรนซ์คำนวณจุดถัดไปในสามมิติทีละขั้น จุดแสงจะวิ่งไปตามเส้นทางนั้น ลองตั้งซิกมาเป็น 10 แล้วขยับค่าโรจาก 18 ไป 28 เพื่อเทียบลักษณะวงวน",
  ),
  "mirror-ink": label(
    "Your first stroke replaces the sample. Each line is reflected and repeated around the center. Pause to draw on a still canvas, then adjust the mirror count. Restart clears the drawing.",
    "เส้นแรกที่วาดจะแทนที่ภาพตัวอย่าง ทุกเส้นจะสะท้อนและหมุนซ้ำรอบจุดกลาง ลองหยุดภาพก่อนวาดแล้วปรับจำนวนกระจก กดเริ่มภาพใหม่เพื่อล้างเส้นที่วาด",
  ),
  "star-tunnel": label(
    "Each star moves toward the viewer. Dividing its position by its depth makes nearby stars appear to move faster. Shorten the light trails to see individual points.",
    "ดาวแต่ละดวงเคลื่อนเข้าหาผู้ชม เมื่อหารพิกัดด้วยระยะลึก ดาวที่ใกล้จะดูเคลื่อนที่เร็วกว่า ลองลดความยาวแสงเพื่อแยกดูดาวแต่ละดวง",
  ),
  "spiral-garden": label(
    "Each seed turns by the same angle, while its radius grows with the square root of its index. Set the angle to 135° for eight spokes and return to 137.51° for a dense spiral.",
    "แต่ละเมล็ดหมุนต่อจากเมล็ดก่อนหน้าด้วยมุมคงที่ ระยะจากศูนย์กลางเพิ่มตามรากที่สองของลำดับเมล็ด ลองตั้งมุม 135° เพื่อดูแนวรัศมี 8 แฉก แล้วปรับกลับเป็น 137.51° เพื่อดูเกลียวแน่น",
  ),
  "flow-lines": label(
    "Each thread steps from left to right. Its height changes according to a field of slopes. Turn curl down to zero to isolate the effect of dragging through the threads.",
    "เส้นด้ายเคลื่อนจากซ้ายไปขวาทีละขั้น ความสูงเปลี่ยนตามค่าความชันแต่ละตำแหน่ง ลองลดความโค้งเป็นศูนย์เพื่อดูผลจากการลากเพียงอย่างเดียว",
  ),
};

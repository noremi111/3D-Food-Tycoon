using UnityEngine;
using System.Collections.Generic;

public partial class FoodTycoon : MonoBehaviour {
 [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
 static void Boot(){if(FindObjectOfType<FoodTycoon>()==null)new GameObject("Food Tycoon").AddComponent<FoodTycoon>();}
 class Guest {public GameObject body;public Vector3 seat;public int state;public float patience=120;}
 readonly List<Guest> guests=new List<Guest>();
 readonly List<Vector3> tables=new List<Vector3>(), chairs=new List<Vector3>(), furniture=new List<Vector3>();
 readonly Dictionary<GameObject,string> stations=new Dictionary<GameObject,string>();
 Transform player,view; CharacterController controller; Transform building;
 float pitch,arrival=3,cook,vertical; int cash=200,tier=1,decor,placing,served; string held="",notice="Buy a table and a chair to open your diner."; bool locked=true;
 float Width=>8+tier*4; float Depth=>8+tier*3;
 readonly Dictionary<Color,Material> materials=new Dictionary<Color,Material>();
 Material Mat(Color c){if(materials.TryGetValue(c,out var cached))return cached;var template=Resources.Load<Material>("RuntimeStandard");var m=template!=null?new Material(template):new Material(Shader.Find("Standard"));m.color=c;materials[c]=m;return m;}
 GameObject Box(string n,Vector3 p,Vector3 s,Color c,Transform parent=null,PrimitiveType shape=PrimitiveType.Cube){
 var o=GameObject.CreatePrimitive(shape);o.name=n;if(parent)o.transform.SetParent(parent,false);o.transform.position=p;o.transform.localScale=s;o.GetComponent<Renderer>().sharedMaterial=Mat(c);return o;}
 Color cream=new Color(.94f,.87f,.73f),wood=new Color(.52f,.30f,.16f),green=new Color(.23f,.53f,.31f),steel=new Color(.58f,.63f,.67f);
 void Start(){
 InitMobile();
 RenderSettings.ambientLight=new Color(.65f,.67f,.72f);
 var sun=new GameObject("Sun").AddComponent<Light>();sun.type=LightType.Directional;sun.intensity=1.3f;sun.transform.rotation=Quaternion.Euler(48,-35,0);sun.shadows=mobile?LightShadows.None:LightShadows.Soft;
 Box("Town ground",new Vector3(0,-.55f,0),new Vector3(150,1,150),green);
 Box("Road",new Vector3(0,-.04f,-15),new Vector3(140,.1f,8),new Color(.25f,.28f,.30f));
 for(int i=-6;i<=6;i++){Box("Road marking",new Vector3(i*10,.025f,-15),new Vector3(4,.02f,.12f),Color.white);}
 for(int i=-3;i<=3;i++){
 float x=i*17;Box("Sidewalk",new Vector3(x,.02f,-9.6f),new Vector3(17,.2f,2),cream);
 for(int j=0;j<2;j++){float z=j==0?-29:28;float h=5+Mathf.Abs(i%3)*2;
 var col=Color.Lerp(cream,new Color(.63f,.38f,.29f),((i+3)%4)/4f);
 Box("Town house",new Vector3(x,h/2,z),new Vector3(11,h,9),col);
 Box("Roof",new Vector3(x,h+.25f,z),new Vector3(11.5f,.5f,9.5f),wood);
 for(int k=-1;k<=1;k++)for(int f=0;f<2;f++)Box("Window",new Vector3(x+k*3,1.8f+f*2.4f,z+(j==0?4.53f:-4.53f)),new Vector3(1.7f,1.3f,.08f),new Color(.23f,.46f,.61f));}
 Box("Tree trunk",new Vector3(x+6,1,-7.7f),new Vector3(.35f,2,.35f),wood);
 Box("Tree crown",new Vector3(x+6,2.7f,-7.7f),new Vector3(2.4f,2.4f,2.4f),green,null,PrimitiveType.Sphere);
 }
 BuildRestaurant();
 var p=new GameObject("Player");player=p.transform;player.position=new Vector3(0,.15f,0);controller=p.AddComponent<CharacterController>();controller.height=1.8f;controller.radius=.32f;controller.center=new Vector3(0,.9f,0);
 var cam=new GameObject("First person camera");cam.transform.SetParent(player,false);cam.transform.localPosition=new Vector3(0,1.65f,0);view=cam.transform;cam.AddComponent<Camera>().farClipPlane=180;cam.AddComponent<AudioListener>();SetLock(!mobile);
 }
 void BuildRestaurant(){
 if(building)Destroy(building.gameObject);stations.Clear();building=new GameObject("Restaurant shell").transform;
 float w=Width,d=Depth;Color wall=new Color(.91f,.92f,.86f);
 Box("Dining floor",new Vector3(0,.03f,0),new Vector3(w,.16f,d),cream,building);
 for(int i=0;i<Mathf.FloorToInt(w);i++)for(int j=0;j<Mathf.FloorToInt(d);j++)if((i+j)%2==0)Box("Tile",new Vector3(-w/2+i+.5f,.12f,-d/2+j+.5f),new Vector3(.97f,.025f,.97f),new Color(.78f,.77f,.69f),building).GetComponent<Collider>().enabled=false;
 Box("Back wall",new Vector3(0,1.6f,d/2),new Vector3(w,3.2f,.2f),wall,building);
 foreach(int side in new[]{-1,1})Box("Side wall",new Vector3(side*w/2,1.6f,0),new Vector3(.2f,3.2f,d),wall,building);
 foreach(int side in new[]{-1,1}){Box("Front wall",new Vector3(side*(w+2)/4,1.6f,-d/2),new Vector3((w-2)/2,3.2f,.2f),wall,building);Box("Shop window",new Vector3(side*(w+2)/4,1.75f,-d/2-.13f),new Vector3((w-3)/2,1.4f,.08f),new Color(.25f,.5f,.65f),building);}
 Box("Sign",new Vector3(0,2.8f,-d/2-.2f),new Vector3(3,.6f,.2f),new Color(.8f,.2f,.13f),building);
 var label=new GameObject("DINER sign");label.transform.SetParent(building);label.transform.position=new Vector3(0,2.8f,-d/2-.32f);var tm=label.AddComponent<TextMesh>();tm.text="FOOD TYCOON";tm.anchor=TextAnchor.MiddleCenter;tm.characterSize=.15f;tm.fontSize=70;tm.color=Color.white;
 Station("Fridge",new Vector3(-3,1,3.5f),new Vector3(1.2f,2,1),steel);
 Station("Grill",new Vector3(-1,.65f,3.5f),new Vector3(1.5f,1.3f,1),new Color(.2f,.22f,.25f));
 Station("Serving counter",new Vector3(1,.55f,3.5f),new Vector3(1.5f,1.1f,1),wood);
 }
 void Station(string name,Vector3 p,Vector3 s,Color c){var o=Box(name,p,s,c,building);stations[o]=name;}
 void SetLock(bool b){if(mobile)b=false;locked=b;Cursor.lockState=b?CursorLockMode.Locked:CursorLockMode.None;Cursor.visible=!b;}
 void Update(){
 if(!mobile && Input.touchCount>0){mobile=true;ConfigureMobile();SetLock(false);}
 if(mobile){UpdateTouch();}
 else {
 if(Input.GetKeyDown(KeyCode.Escape))SetLock(!locked);
 if(!locked && Input.GetMouseButtonDown(0))SetLock(true);
 if(locked){
 player.Rotate(0,Input.GetAxis("Mouse X")*2.3f,0);pitch=Mathf.Clamp(pitch-Input.GetAxis("Mouse Y")*2.3f,-85,85);view.localRotation=Quaternion.Euler(pitch,0,0);
 Vector3 move=Vector3.ClampMagnitude(player.forward*((Input.GetKey(KeyCode.W)?1:0)-(Input.GetKey(KeyCode.S)?1:0))+player.right*((Input.GetKey(KeyCode.D)?1:0)-(Input.GetKey(KeyCode.A)?1:0)),1);
 vertical=controller.isGrounded?-.5f:vertical-20*Time.deltaTime;controller.Move((move*4+Vector3.up*vertical)*Time.deltaTime);
 if(Input.GetKeyDown(KeyCode.Alpha1))placing=1;if(Input.GetKeyDown(KeyCode.Alpha2))placing=2;if(Input.GetKeyDown(KeyCode.Alpha3))placing=3;if(Input.GetMouseButtonDown(1))placing=0;
 if(Input.GetMouseButtonDown(0)&&placing>0)Place();
 if(Input.GetKeyDown(KeyCode.E))Interact();
 if(Input.GetKeyDown(KeyCode.U))Expand();
 }
 }
 if(cook>0){cook=Mathf.Max(0,cook-Time.deltaTime);if(cook==0)notice="Burger ready! Pick it up at the grill.";}
 arrival-=Time.deltaTime;if(arrival<=0){arrival=Mathf.Max(4,17-decor*1.5f);Spawn();}
 for(int i=guests.Count-1;i>=0;i--){var g=guests[i];g.patience-=Time.deltaTime;g.body.transform.position=Vector3.MoveTowards(g.body.transform.position,g.seat+Vector3.up*.9f,2*Time.deltaTime);if(g.patience<=0){Destroy(g.body);guests.RemoveAt(i);notice="A guest left unhappy.";}}
 }
 bool IsSeat(Vector3 c){return tables.Exists(t=>Vector3.Distance(t,c)<2.1f)&&!guests.Exists(g=>Vector3.Distance(g.seat,c)<.2f);}
 void Spawn(){int i=chairs.FindIndex(c=>IsSeat(c));if(i<0)return;Vector3 seat=chairs[i];
 var body=Box("Guest",new Vector3(0,.9f,-Depth/2-2),new Vector3(.65f,1.7f,.65f),new Color(.25f,.4f,.8f),null,PrimitiveType.Capsule);
 guests.Add(new Guest{body=body,seat=seat});notice="New guest! Take their order with E.";}
 bool Aim(out RaycastHit hit){return Physics.Raycast(view.position,view.forward,out hit,4.5f);}
 void Place(){if(!Aim(out var hit)||hit.collider.gameObject.name!="Dining floor"){notice="Aim at the dining floor.";return;}
 Vector3 p=hit.point;p.x=Mathf.Round(p.x*2)/2;p.z=Mathf.Round(p.z*2)/2;p.y=.12f;
 if(Mathf.Abs(p.x)>Width/2-.8f||p.z>2||p.z<-Depth/2+.8f||Vector3.Distance(p,new Vector3(player.position.x,.12f,player.position.z))<1||furniture.Exists(f=>Vector3.Distance(f,p)<.95f)){notice="Placement blocked.";return;}
 int price=placing==1?40:placing==2?20:30;if(cash<price){notice="Not enough cash.";return;}cash-=price;furniture.Add(p);
 if(placing==1){tables.Add(p);Box("Table top",p+Vector3.up*.83f,new Vector3(1.1f,.12f,1.1f),wood);Box("Table pedestal",p+Vector3.up*.4f,new Vector3(.2f,.8f,.2f),wood);}
 else if(placing==2){chairs.Add(p);Box("Chair seat",p+Vector3.up*.45f,new Vector3(.55f,.13f,.55f),wood);Box("Chair back",p+new Vector3(0,.77f,.24f),new Vector3(.55f,.6f,.1f),wood);}
 else{decor++;Box("Planter",p+Vector3.up*.25f,new Vector3(.55f,.5f,.55f),wood);Box("Plant",p+Vector3.up*.75f,new Vector3(.75f,.8f,.75f),green,null,PrimitiveType.Sphere);}
 notice="Furniture purchased.";placing=0;
 }
 void Interact(){if(!Aim(out var hit))return;var o=hit.collider.gameObject;
 var g=guests.Find(x=>x.body==o);
 if(g!=null){if(g.state==0){g.state=1;notice="Order: burger. Collect ingredients from the fridge.";}else if(held=="Burger"){held="";cash+=35;served++;Destroy(g.body);guests.Remove(g);notice="Served! +35 cash.";}else notice="This guest is waiting for a burger.";return;}
 if(!stations.TryGetValue(o,out string station))return;
 if(station=="Fridge"){if(held!=""||cash<5){notice="Hands full or insufficient cash.";return;}if(!guests.Exists(x=>x.state==1)){notice="Take a guest order first.";return;}cash-=5;held="Ingredients";notice="Ingredients collected. Use the grill.";}
 else if(station=="Grill"){if(held=="Ingredients"&&cook==0&&!ready){held="";cook=5;ready=true;notice="Cooking burger...";}else if(ready&&cook==0&&held==""){held="Burger";ready=false;notice="Serve the burger to your guest.";}else notice="Grill: cooking or needs ingredients.";}
 else notice="Deliver food directly to your guest.";
 }
 bool ready;
 void Expand(){if(tier>=3){notice="Largest prototype restaurant reached.";return;}int price=tier*200;if(cash<price){notice="Expansion costs "+price;return;}cash-=price;tier++;BuildRestaurant();notice="Restaurant expanded!";}
 void OnGUI(){
 if(mobile){DrawMobile();return;}
 GUI.Box(new Rect(12,12,350,145),"FOOD TYCOON  |  Tier "+tier);
 GUI.Label(new Rect(24,38,330,25),"Cash: "+cash+"   Served: "+served+"   Decor: "+decor);
 GUI.Label(new Rect(24,60,330,25),"Holding: "+(held==""?"Nothing":held)+"   Guests: "+guests.Count);
 GUI.Label(new Rect(24,82,330,25),cook>0?"Cooking: "+cook.ToString("0.0")+" s":ready?"Burger ready":"Grill idle");
 GUI.Label(new Rect(24,108,330,40),notice);
 GUI.Box(new Rect(12,Screen.height-90,Mathf.Min(Screen.width-24,650),78),"WASD / Mouse  |  E interact  |  U expand  |  Esc cursor");
 GUI.Label(new Rect(24,Screen.height-66,600,25),"1 Table (40)   2 Chair (20)   3 Plant (30)   Click place / RMB cancel");
 if(placing>0)GUI.Label(new Rect(24,Screen.height-42,600,25),"Placement mode: "+new[]{"","Table","Chair","Plant"}[placing]);
 GUI.Label(new Rect(Screen.width/2-5,Screen.height/2-12,20,24),"+");
 if(view&&Aim(out var hit))GUI.Label(new Rect(Screen.width/2-100,Screen.height/2+20,250,30),hit.collider.gameObject.name);
 }
}

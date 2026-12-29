using UnityEngine;
using System.Runtime.InteropServices;

public partial class FoodTycoon {
 bool mobile;
 int moveFinger=-1, lookFinger=-1;
 Vector2 stickOrigin, stickDelta;
 GUIStyle mobileText,mobileSmall,mobileButton;
 Texture2D panelTex,buttonTex,activeTex;
 #if UNITY_WEBGL && !UNITY_EDITOR
 [DllImport("__Internal")] static extern int DinerIsTouchDevice();
 #endif
 void InitMobile(){
 mobile=Application.isMobilePlatform || Input.touchSupported;
 #if UNITY_WEBGL && !UNITY_EDITOR
 mobile=mobile||DinerIsTouchDevice()!=0;
 #endif
 if(mobile)ConfigureMobile();
 }
 void ConfigureMobile(){Input.simulateMouseWithTouches=false;QualitySettings.antiAliasing=0;QualitySettings.shadows=ShadowQuality.Disable;Application.targetFrameRate=30;}
 float UIScale=>Mathf.Min(Screen.width/800f,Screen.height/360f);
 float UW=>Screen.width/UIScale;
 float UH=>Screen.height/UIScale;
 Rect SafeGUI {get {var a=Screen.safeArea;return new Rect(a.x/UIScale,(Screen.height-a.yMax)/UIScale,a.width/UIScale,a.height/UIScale);}}
 Rect ActionRect(int i){var a=SafeGUI;return new Rect(a.xMax-100,a.yMax-55-i*53,88,48);}
 Rect BuildRect(int i){var a=SafeGUI;return new Rect(a.center.x-141+i*72,a.yMax-49,68,42);}
 Rect MoveZone(){var a=SafeGUI;return new Rect(a.x,a.y+94,a.width*.36f,Mathf.Max(0,a.height-94));}
 bool HitAction(Vector2 p){
 for(int i=0;i<4;i++)if(BuildRect(i).Contains(p)){placing=i==3?0:i+1;return true;}
 if(ActionRect(0).Contains(p)){if(placing>0)Place();else Interact();return true;}
 if(ActionRect(1).Contains(p)){Expand();return true;}
 return false;
 }
 void UpdateTouch(){
 if(Screen.height>Screen.width){moveFinger=lookFinger=-1;stickDelta=Vector2.zero;return;}
 if(!Application.isFocused){moveFinger=lookFinger=-1;stickDelta=Vector2.zero;return;}
 bool seenMove=false,seenLook=false;
 foreach(var t in Input.touches){
 var p=new Vector2(t.position.x,Screen.height-t.position.y)/UIScale;
 bool end=t.phase==TouchPhase.Ended||t.phase==TouchPhase.Canceled;
 if(t.phase==TouchPhase.Began){
 if(HitAction(p))continue;
 if(MoveZone().Contains(p)&&moveFinger==-1){moveFinger=t.fingerId;stickOrigin=p;stickDelta=Vector2.zero;}
 else if(p.x>SafeGUI.center.x&&p.y>SafeGUI.y+80&&lookFinger==-1){lookFinger=t.fingerId;}
 }
 if(t.fingerId==moveFinger){seenMove=!end;if(end){moveFinger=-1;stickDelta=Vector2.zero;}else stickDelta=Vector2.ClampMagnitude((p-stickOrigin)/52f,1);}
 else if(t.fingerId==lookFinger){seenLook=!end;if(end)lookFinger=-1;else if(t.phase==TouchPhase.Moved){var d=t.deltaPosition/UIScale;player.Rotate(0,d.x*.23f,0);pitch=Mathf.Clamp(pitch-d.y*.23f,-80,80);view.localRotation=Quaternion.Euler(pitch,0,0);}}
 }
 if(!seenMove){moveFinger=-1;stickDelta=Vector2.zero;}if(!seenLook)lookFinger=-1;
 var m=player.right*stickDelta.x-player.forward*stickDelta.y;
 vertical=controller.isGrounded?-.5f:vertical-20*Time.deltaTime;controller.Move((m*4+Vector3.up*vertical)*Time.deltaTime);
 }
 Texture2D Solid(Color c){var t=new Texture2D(1,1);t.SetPixel(0,0,c);t.Apply();return t;}
 void MakeStyles(){
 if(panelTex)return;
 panelTex=Solid(new Color(.07f,.10f,.13f,.84f));buttonTex=Solid(new Color(.15f,.23f,.27f,.92f));activeTex=Solid(new Color(.16f,.48f,.33f,.98f));
 mobileText=new GUIStyle(GUI.skin.label){fontSize=16,wordWrap=true};mobileText.normal.textColor=Color.white;
 mobileSmall=new GUIStyle(mobileText){fontSize=13};
 mobileButton=new GUIStyle(mobileText){alignment=TextAnchor.MiddleCenter,fontStyle=FontStyle.Bold,fontSize=15};
 }
 void MobileTile(Rect r,string s,bool active=false){GUI.DrawTexture(r,active?activeTex:buttonTex);GUI.Label(r,s,mobileButton);}
 void DrawMobile(){
 MakeStyles();var old=GUI.matrix;GUI.matrix=Matrix4x4.TRS(Vector3.zero,Quaternion.identity,new Vector3(UIScale,UIScale,1));var a=SafeGUI;
 if(Screen.height>Screen.width){GUI.DrawTexture(new Rect(0,0,UW,UH),panelTex);GUI.Label(new Rect(20,UH/2-50,UW-40,100),"Rotate phone to landscape",mobileButton);GUI.matrix=old;return;}
 GUI.DrawTexture(new Rect(a.x+8,a.y+6,310,65),panelTex);
 GUI.Label(new Rect(a.x+16,a.y+9,300,23),"Cash: "+cash+"   Level "+tier+"   Guests "+guests.Count,mobileText);
 GUI.Label(new Rect(a.x+16,a.y+34,296,32),"Hand: "+(held==""?"Empty":held)+"  |  "+(cook>0?"Grill "+cook.ToString("0")+"s":ready?"Burger ready":"Grill idle"),mobileSmall);
 GUI.DrawTexture(new Rect(a.center.x-155,a.y+76,310,44),panelTex);
 GUI.Label(new Rect(a.center.x-149,a.y+78,298,42),notice,mobileSmall);
 GUI.Label(new Rect(UW/2-8,UH/2-10,20,20),"+",mobileText);
 if(view&&Aim(out var hit))GUI.Label(new Rect(UW/2-85,UH/2+12,170,28),hit.collider.gameObject.name,mobileSmall);
 var origin=moveFinger>=0?stickOrigin:new Vector2(a.x+78,a.yMax-74);
 GUI.DrawTexture(new Rect(origin.x-46,origin.y-46,92,92),panelTex);
 var knob=origin+stickDelta*36;GUI.DrawTexture(new Rect(knob.x-19,knob.y-19,38,38),activeTex);
 GUI.Label(new Rect(a.x+14,a.yMax-20,150,20),"MOVE",mobileSmall);
 MobileTile(ActionRect(0),placing>0?"PLACE":"USE",true);MobileTile(ActionRect(1),"EXPAND");
 MobileTile(BuildRect(0),"TABLE\n40",placing==1);MobileTile(BuildRect(1),"CHAIR\n20",placing==2);MobileTile(BuildRect(2),"PLANT\n30",placing==3);MobileTile(BuildRect(3),"CANCEL");
 GUI.matrix=old;
 }
}

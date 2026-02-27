from flask import Flask,render_template,request
app = Flask(__name__)


@app.route('/home',methods=['GET','POST'])


def index():
    return render_template('index.html')


# @app.route('/va',methods=['POST','GET'])
# def Validate():
#     if request.method == 'POST':
#         username = request.form.get('username')
#         password = request.form.get('password')
#         if username == 'admin' and password == '123':
#             return render_template('index.html')
#         else:
#             return render_template('Login.html')
#     else:
#         return render_template('Login.html')
    

# @app.route('/home',method=['POST','GET'])
# def Home():
#     return render_template('Marks.html')


# @app.route('/result',methods=['POST','GET'])

# def Marks():
#     if request.method == 'POST':
#         mark = request.form.get('marks')
#         inputs = [[28],[35],[60],[75],[100]]
#         outputs = ['fail','pass','secondclass','first class']

#         from sklearn.svm import SVC
#         model = SVC()
#         model.fit(inputs,outputs)
#         result = model.predict([[mark]])
#         return render_template('result.html',{'result':result[0]})
#     else:
#         return render_template('Marks.html')


    


if (__name__)=="__main__":
    app.run(debug=True) 

